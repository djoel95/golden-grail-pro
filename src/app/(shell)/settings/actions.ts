"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";

const taxSchema = z.object({
  taxScout: z.coerce.number().min(0).max(1),
  premios: z.coerce.number().min(0).max(1),
  weeklyBonus: z.coerce.number().min(0).max(1),
});

export async function updateTaxes(formData: FormData) {
  const parsed = taxSchema.parse({
    taxScout: formData.get("taxScout"),
    premios: formData.get("premios"),
    weeklyBonus: formData.get("weeklyBonus"),
  });

  if (parsed.taxScout + parsed.premios >= 1) {
    throw new Error("La suma de tasas de loot debe ser menor a 100%.");
  }

  await prisma.adminTax.upsert({
    where: { key: "tax_scout" },
    update: { rate: parsed.taxScout, label: "Tax scout" },
    create: { key: "tax_scout", rate: parsed.taxScout, label: "Tax scout" },
  });

  await prisma.adminTax.upsert({
    where: { key: "premios" },
    update: { rate: parsed.premios, label: "Premios" },
    create: { key: "premios", rate: parsed.premios, label: "Premios" },
  });

  await prisma.adminTax.upsert({
    where: { key: "weekly_bonus" },
    update: { rate: parsed.weeklyBonus, label: "Bono semanal Top 5" },
    create: {
      key: "weekly_bonus",
      rate: parsed.weeklyBonus,
      label: "Bono semanal Top 5",
    },
  });

  revalidatePath("/settings");
  revalidatePath("/activities/new");
  revalidatePath("/weekly");
  revalidatePath("/");
}

const treasurySchema = z.object({
  premiosSpent: z.string().min(1),
  notes: z.string().optional(),
});

export async function updateTreasury(formData: FormData) {
  const parsed = treasurySchema.parse({
    premiosSpent: formData.get("premiosSpent"),
    notes: formData.get("notes"),
  });

  const cleaned = parsed.premiosSpent.replaceAll(".", "").replaceAll(",", "");
  const premiosSpent = BigInt(cleaned || "0");

  await prisma.guildTreasury.upsert({
    where: { id: "main" },
    update: {
      premiosSpent,
      notes: parsed.notes?.trim() || null,
    },
    create: {
      id: "main",
      premiosSpent,
      notes: parsed.notes?.trim() || null,
    },
  });

  revalidatePath("/");
}
