import { prisma } from "@/lib/db";

export type TaxConfig = {
  taxScout: number;
  premios: number;
  weeklyBonus: number;
  discountTotal: number;
};

export async function getTaxConfig(): Promise<TaxConfig> {
  const taxes = await prisma.adminTax.findMany();
  let taxScout = 0.1;
  let premios = 0.1;
  let weeklyBonus = 0.05;
  for (const t of taxes) {
    const rate = Number(t.rate);
    if (t.key === "tax_scout") taxScout = rate;
    if (t.key === "premios") premios = rate;
    if (t.key === "weekly_bonus") weeklyBonus = rate;
  }
  return {
    taxScout,
    premios,
    weeklyBonus,
    discountTotal: taxScout + premios,
  };
}
