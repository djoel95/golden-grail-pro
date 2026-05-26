"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { amountForPenaltyLevel } from "@/lib/penalty-levels";

const createSchema = z.object({
  playerId: z.string().min(1),
  level: z.string().min(1),
  amount: z.string().optional(),
  penaltyDate: z.string().optional(),
  notes: z.string().optional(),
});

export async function createPenalty(formData: FormData) {
  const parsed = createSchema.parse({
    playerId: formData.get("playerId"),
    level: formData.get("level"),
    amount: formData.get("amount") || undefined,
    penaltyDate: formData.get("penaltyDate") || undefined,
    notes: formData.get("notes") || undefined,
  });

  const fromLevel = amountForPenaltyLevel(parsed.level);
  const custom = parsed.amount?.replaceAll(".", "").replaceAll(",", "");
  const amount =
    custom && custom.length > 0
      ? BigInt(custom)
      : fromLevel ?? BigInt(0);

  if (amount <= 0n) {
    throw new Error("Monto de multa inválido.");
  }

  await prisma.penalty.create({
    data: {
      playerId: parsed.playerId,
      level: parsed.level,
      amount,
      penaltyDate: parsed.penaltyDate
        ? new Date(parsed.penaltyDate)
        : new Date(),
      notes: parsed.notes?.trim() || null,
      paid: false,
    },
  });

  revalidatePath("/penalties");
}

export async function markPenaltyPaidForm(formData: FormData) {
  const id = String(formData.get("penaltyId") ?? "");
  await prisma.penalty.update({
    where: { id },
    data: { paid: true },
  });
  revalidatePath("/penalties");
}

export async function markPenaltyUnpaidForm(formData: FormData) {
  const id = String(formData.get("penaltyId") ?? "");
  await prisma.penalty.update({
    where: { id },
    data: { paid: false },
  });
  revalidatePath("/penalties");
}
