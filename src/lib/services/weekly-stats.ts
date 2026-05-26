import { prisma } from "@/lib/db";
import { getTaxConfig } from "./tax-config";

/**
 * Solo cuenta actividades con `activityDate` dentro del rango.
 * No usa createdAt (evita que el import masivo distorsione la semana).
 */
export async function getWeeklyParticipationStats(start: Date, end: Date) {
  const config = await getTaxConfig();
  const { taxScout, premios, weeklyBonus: weeklyBonusRate, discountTotal } =
    config;

  const dateFilter = {
    activityDate: {
      gte: start,
      lte: end,
    },
  };

  const participations = await prisma.activityParticipant.findMany({
    where: {
      attended: true,
      activity: dateFilter,
    },
    select: {
      playerId: true,
      player: { select: { nick: true } },
      activityId: true,
    },
  });

  const activities = await prisma.activity.findMany({
    where: dateFilter,
    select: {
      id: true,
      lootSilverTotal: true,
      lootItemsTotal: true,
      activityDate: true,
    },
  });

  let totalTaxCollected = 0;
  for (const a of activities) {
    const gross = Number(a.lootSilverTotal) + Number(a.lootItemsTotal);
    totalTaxCollected += gross * discountTotal;
  }

  const countByPlayer = new Map<string, { nick: string; count: number }>();
  for (const p of participations) {
    const cur = countByPlayer.get(p.playerId) ?? {
      nick: p.player.nick,
      count: 0,
    };
    cur.count += 1;
    countByPlayer.set(p.playerId, cur);
  }

  const ranked = [...countByPlayer.entries()]
    .map(([playerId, v]) => ({ playerId, nick: v.nick, count: v.count }))
    .sort((a, b) => b.count - a.count || a.nick.localeCompare(b.nick));

  const top5 = ranked.slice(0, 5);
  const bonusPool = Math.floor(totalTaxCollected * weeklyBonusRate);
  const bonusPerWinner =
    top5.length > 0 ? Math.floor(bonusPool / top5.length) : 0;

  return {
    start: start.toISOString(),
    end: end.toISOString(),
    taxScout,
    premios,
    discountTotal,
    weeklyBonusRate,
    totalTaxCollected: Math.floor(totalTaxCollected),
    bonusPool,
    bonusPerWinner,
    totalParticipations: participations.length,
    uniquePlayers: ranked.length,
    activitiesInWeek: activities.length,
    top5,
    ranked: ranked.slice(0, 20),
  };
}
