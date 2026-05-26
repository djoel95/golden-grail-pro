import { prisma } from "@/lib/db";

export type PaymentDebtRow = {
  participationId: string;
  activityId: string;
  legacyId: number | null;
  activityDate: Date | null;
  payoutSilver: bigint;
  payoutItems: bigint;
  silverPaid: boolean;
  itemsPaid: boolean;
};

export type PlayerPaymentSummary = {
  playerId: string;
  nick: string;
  cofreGroup: string | null;
  role: string;
  attendances: number;
  pendingSilver: bigint;
  pendingItems: bigint;
  paidSilver: bigint;
  paidItems: bigint;
  debts: PaymentDebtRow[];
};

export async function getPaymentsSummary(): Promise<PlayerPaymentSummary[]> {
  const players = await prisma.player.findMany({
    where: { active: true },
    orderBy: { nick: "asc" },
    select: {
      id: true,
      nick: true,
      cofreGroup: true,
      role: true,
      participations: {
        select: {
          id: true,
          activityId: true,
          payoutSilver: true,
          payoutItems: true,
          silverPaid: true,
          itemsPaid: true,
          activity: {
            select: {
              legacyId: true,
              activityDate: true,
            },
          },
        },
      },
    },
  });

  return players.map((p) => {
    let pendingSilver = 0n;
    let pendingItems = 0n;
    let paidSilver = 0n;
    let paidItems = 0n;
    const debtMap = new Map<string, PaymentDebtRow>();

    for (const part of p.participations) {
      const { payoutSilver: silver, payoutItems: items } = part;

      if (!part.silverPaid && silver > 0n) pendingSilver += silver;
      else if (part.silverPaid && silver > 0n) paidSilver += silver;

      if (!part.itemsPaid && items > 0n) pendingItems += items;
      else if (part.itemsPaid && items > 0n) paidItems += items;

      const hasPendingSilver = !part.silverPaid && silver > 0n;
      const hasPendingItems = !part.itemsPaid && items > 0n;
      if (hasPendingSilver || hasPendingItems) {
        debtMap.set(part.id, {
          participationId: part.id,
          activityId: part.activityId,
          legacyId: part.activity.legacyId,
          activityDate: part.activity.activityDate,
          payoutSilver: silver,
          payoutItems: items,
          silverPaid: part.silverPaid,
          itemsPaid: part.itemsPaid,
        });
      }
    }

    const debts = [...debtMap.values()].sort((a, b) => {
      return (b.legacyId ?? 0) - (a.legacyId ?? 0);
    });

    return {
      playerId: p.id,
      nick: p.nick,
      cofreGroup: p.cofreGroup,
      role: p.role,
      attendances: p.participations.length,
      pendingSilver,
      pendingItems,
      paidSilver,
      paidItems,
      debts,
    };
  });
}

export function serializePaymentsSummary(rows: PlayerPaymentSummary[]) {
  return rows.map((r) => ({
    ...r,
    pendingSilver: r.pendingSilver.toString(),
    pendingItems: r.pendingItems.toString(),
    paidSilver: r.paidSilver.toString(),
    paidItems: r.paidItems.toString(),
    debts: r.debts.map((d) => ({
      ...d,
      payoutSilver: d.payoutSilver.toString(),
      payoutItems: d.payoutItems.toString(),
      activityDate: d.activityDate?.toISOString() ?? null,
    })),
  }));
}

export type SerializedPlayerPaymentSummary = ReturnType<
  typeof serializePaymentsSummary
>[number];
