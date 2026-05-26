"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { calculateLootSplit } from "@/lib/services/loot-split";

const participantSchema = z.object({
  playerId: z.string().min(1),
  includedInLootSplit: z.boolean(),
});

const createActivitySchema = z.object({
  activityDate: z.string().optional(),
  lootSilverTotal: z.string().min(1),
  lootItemsTotal: z.string().min(1),
  scoutExtra: z.coerce.number().int().min(0).default(0),
  looterPlayerId: z.string().optional().nullable(),
  participants: z.array(participantSchema).min(1),
  discountTotal: z.number().min(0).max(1),
});

export async function createActivity(input: z.infer<typeof createActivitySchema>) {
  const parsed = createActivitySchema.parse(input);

  const lootSilverTotal = BigInt(parsed.lootSilverTotal);
  const lootItemsTotal = BigInt(parsed.lootItemsTotal);

  const splits = calculateLootSplit({
    lootSilverTotal,
    lootItemsTotal,
    scoutExtra: parsed.scoutExtra,
    participants: parsed.participants,
    discountTotal: parsed.discountTotal,
  });

  const splitMap = new Map(splits.map((s) => [s.playerId, s]));

  const maxLegacy = await prisma.activity.aggregate({
    _max: { legacyId: true },
  });
  const legacyId = (maxLegacy._max.legacyId ?? 0) + 1;

  const activityDate = parsed.activityDate
    ? new Date(parsed.activityDate)
    : new Date();

  const eligibleCount = parsed.participants.filter((p) => p.includedInLootSplit).length;

  await prisma.$transaction(async (tx) => {
    const activity = await tx.activity.create({
      data: {
        legacyId,
        activityDate,
        lootSilverTotal,
        lootItemsTotal,
        playersCountMeta: eligibleCount,
        scoutExtra: parsed.scoutExtra,
        looterPlayerId: parsed.looterPlayerId || null,
        paymentStatus: "PENDING",
      },
    });

    for (const p of parsed.participants) {
      const split = splitMap.get(p.playerId)!;
      await tx.activityParticipant.create({
        data: {
          activityId: activity.id,
          playerId: p.playerId,
          attended: true,
          includedInLootSplit: p.includedInLootSplit,
          payoutSilver: split.payoutSilver,
          payoutItems: split.payoutItems,
          silverPaid: false,
          itemsPaid: false,
        },
      });
    }
  });

  revalidatePath("/activities");
  revalidatePath("/payments");
  revalidatePath("/");
  redirect("/activities");
}

const markActivitySchema = z.object({
  activityId: z.string().min(1),
  markSilver: z.boolean().optional(),
  markItems: z.boolean().optional(),
});

export async function markActivityPaid(input: z.infer<typeof markActivitySchema>) {
  const parsed = markActivitySchema.parse(input);

  if (parsed.markSilver) {
    await prisma.activityParticipant.updateMany({
      where: { activityId: parsed.activityId, payoutSilver: { gt: 0 } },
      data: { silverPaid: true },
    });
  }
  if (parsed.markItems) {
    await prisma.activityParticipant.updateMany({
      where: { activityId: parsed.activityId, payoutItems: { gt: 0 } },
      data: { itemsPaid: true },
    });
  }

  await syncActivityPaymentStatus(parsed.activityId);

  revalidatePath("/activities");
  revalidatePath("/payments");
  revalidatePath("/");
}

async function syncActivityPaymentStatus(activityId: string) {
  const parts = await prisma.activityParticipant.findMany({
    where: { activityId },
    select: { silverPaid: true, itemsPaid: true, payoutSilver: true, payoutItems: true },
  });

  if (parts.length === 0) return;

  let allPaid = true;
  let anyPaid = false;

  for (const p of parts) {
    const needsSilver = p.payoutSilver > 0n;
    const needsItems = p.payoutItems > 0n;
    const silverOk = !needsSilver || p.silverPaid;
    const itemsOk = !needsItems || p.itemsPaid;
    if (silverOk && itemsOk) anyPaid = true;
    else allPaid = false;
  }

  const status = allPaid ? "PAID" : anyPaid ? "PARTIAL" : "PENDING";

  await prisma.activity.update({
    where: { id: activityId },
    data: { paymentStatus: status },
  });
}

const updateDateSchema = z.object({
  activityId: z.string().min(1),
  activityDate: z.string().min(1),
});

export async function updateActivityDate(formData: FormData) {
  const parsed = updateDateSchema.parse({
    activityId: formData.get("activityId"),
    activityDate: formData.get("activityDate"),
  });

  await prisma.activity.update({
    where: { id: parsed.activityId },
    data: { activityDate: new Date(parsed.activityDate) },
  });

  revalidatePath("/activities");
  revalidatePath("/weekly");
  revalidatePath("/");
}

/** Asigna fechas desde 1 ene 2026, +1 día por actividad (solo sin fecha), orden por legacyId. */
export async function backfillActivityDatesFromJanuary() {
  const start = new Date(Date.UTC(2026, 0, 1));

  const activities = await prisma.activity.findMany({
    where: { activityDate: null },
    orderBy: { legacyId: "asc" },
    select: { id: true },
  });

  for (let i = 0; i < activities.length; i++) {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    await prisma.activity.update({
      where: { id: activities[i].id },
      data: { activityDate: d },
    });
  }

  revalidatePath("/activities");
  revalidatePath("/weekly");
  revalidatePath("/");

  return { updated: activities.length };
}
