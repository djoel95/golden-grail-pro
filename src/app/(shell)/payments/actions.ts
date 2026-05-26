"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";

const markParticipantSchema = z.object({
  participationId: z.string().min(1),
  markSilver: z.boolean().optional(),
  markItems: z.boolean().optional(),
});

export async function markParticipantPaid(input: {
  participationId: string;
  markSilver?: boolean;
  markItems?: boolean;
}) {
  const parsed = markParticipantSchema.parse(input);

  const part = await prisma.activityParticipant.findUnique({
    where: { id: parsed.participationId },
    select: {
      payoutSilver: true,
      payoutItems: true,
      silverPaid: true,
      itemsPaid: true,
    },
  });
  if (!part) throw new Error("Participación no encontrada");

  const data: { silverPaid?: boolean; itemsPaid?: boolean } = {};
  if (parsed.markSilver && part.payoutSilver > 0n) data.silverPaid = true;
  if (parsed.markItems && part.payoutItems > 0n) data.itemsPaid = true;

  if (Object.keys(data).length === 0) return;

  await prisma.activityParticipant.update({
    where: { id: parsed.participationId },
    data,
  });

  revalidatePath("/payments");
}

const markPlayerSchema = z.object({
  playerId: z.string().min(1),
  markSilver: z.boolean().optional(),
  markItems: z.boolean().optional(),
});

export async function markPlayerAllPaid(input: {
  playerId: string;
  markSilver?: boolean;
  markItems?: boolean;
}) {
  const parsed = markPlayerSchema.parse(input);

  if (parsed.markSilver) {
    await prisma.activityParticipant.updateMany({
      where: {
        playerId: parsed.playerId,
        silverPaid: false,
        payoutSilver: { gt: 0 },
      },
      data: { silverPaid: true },
    });
  }

  if (parsed.markItems) {
    await prisma.activityParticipant.updateMany({
      where: {
        playerId: parsed.playerId,
        itemsPaid: false,
        payoutItems: { gt: 0 },
      },
      data: { itemsPaid: true },
    });
  }

  revalidatePath("/payments");
}
