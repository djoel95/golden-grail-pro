import { prisma } from "@/lib/db";
import { getTaxConfig } from "./tax-config";

export async function getDashboardStats() {
  const [playerCount, activityCount, participations, config, topAttendance] =
    await Promise.all([
      prisma.player.count({ where: { active: true } }),
      prisma.activity.count(),
      prisma.activityParticipant.findMany({
        select: {
          payoutSilver: true,
          payoutItems: true,
          silverPaid: true,
          itemsPaid: true,
          playerId: true,
        },
      }),
      getTaxConfig(),
      prisma.activityParticipant.groupBy({
        by: ["playerId"],
        _count: { _all: true },
        orderBy: { _count: { playerId: "desc" } },
        take: 10,
      }),
    ]);

  let pendingSilver = 0n;
  let pendingItems = 0n;
  let totalDistributedSilver = 0n;
  let totalDistributedItems = 0n;

  for (const p of participations) {
    totalDistributedSilver += p.payoutSilver;
    totalDistributedItems += p.payoutItems;
    if (!p.silverPaid) pendingSilver += p.payoutSilver;
    if (!p.itemsPaid) pendingItems += p.payoutItems;
  }

  const { taxScout, premios, discountTotal } = config;

  const topPlayerIds = topAttendance.map((t) => t.playerId);
  const topPlayers = await prisma.player.findMany({
    where: { id: { in: topPlayerIds } },
    select: { id: true, nick: true },
  });
  const nickById = new Map(topPlayers.map((p) => [p.id, p.nick]));

  const top10 = topAttendance.map((t) => ({
    nick: nickById.get(t.playerId) ?? "—",
    count: t._count._all,
  }));

  const pendingActivities = await prisma.activity.count({
    where: { paymentStatus: { in: ["PENDING", "PARTIAL"] } },
  });

  return {
    playerCount,
    activityCount,
    pendingSilver,
    pendingItems,
    totalDistributedSilver,
    totalDistributedItems,
    taxScout,
    premios,
    discountTotal,
    pendingActivities,
    top10,
  };
}
