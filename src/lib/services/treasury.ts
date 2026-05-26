import { prisma } from "@/lib/db";
import { getTaxConfig } from "./tax-config";

export async function getTreasurySummary() {
  const config = await getTaxConfig();

  const activities = await prisma.activity.findMany({
    select: { lootSilverTotal: true, lootItemsTotal: true },
  });

  let totalPremiosFund = 0;
  let totalAdminFund = 0;
  for (const a of activities) {
    const gross = Number(a.lootSilverTotal) + Number(a.lootItemsTotal);
    totalPremiosFund += gross * config.premios;
    totalAdminFund += gross * config.taxScout;
  }

  const treasury = await prisma.guildTreasury.upsert({
    where: { id: "main" },
    update: {},
    create: { id: "main", premiosSpent: 0n },
  });

  const premiosSpent = treasury.premiosSpent;
  const balance = BigInt(Math.floor(totalPremiosFund)) - premiosSpent;

  return {
    totalPremiosFund: Math.floor(totalPremiosFund),
    totalAdminFund: Math.floor(totalAdminFund),
    premiosSpent: Number(premiosSpent),
    balance: Number(balance),
    notes: treasury.notes,
    premiosRate: config.premios,
    taxScoutRate: config.taxScout,
  };
}
