export type SplitParticipant = {
  playerId: string;
  includedInLootSplit: boolean;
};

export type SplitResult = {
  playerId: string;
  payoutSilver: bigint;
  payoutItems: bigint;
};

export function calculateLootSplit(params: {
  lootSilverTotal: bigint;
  lootItemsTotal: bigint;
  scoutExtra: number;
  participants: SplitParticipant[];
  discountTotal: number;
}): SplitResult[] {
  const eligible = params.participants.filter((p) => p.includedInLootSplit);
  const divisor = eligible.length + Math.max(0, params.scoutExtra);

  if (divisor <= 0) {
    return params.participants.map((p) => ({
      playerId: p.playerId,
      payoutSilver: 0n,
      payoutItems: 0n,
    }));
  }

  const netFactor = 1 - params.discountTotal;
  const netSilver = Number(params.lootSilverTotal) * netFactor;
  const netItems = Number(params.lootItemsTotal) * netFactor;
  const silverEach = BigInt(Math.floor(netSilver / divisor));
  const itemsEach = BigInt(Math.floor(netItems / divisor));

  return params.participants.map((p) => ({
    playerId: p.playerId,
    payoutSilver: p.includedInLootSplit ? silverEach : 0n,
    payoutItems: p.includedInLootSplit ? itemsEach : 0n,
  }));
}

export async function getTaxRatesFromDb(
  findMany: () => Promise<Array<{ key: string; rate: { toString(): string } }>>,
) {
  const taxes = await findMany();
  let taxScout = 0.1;
  let premios = 0.1;
  for (const t of taxes) {
    const rate = Number(t.rate);
    if (t.key === "tax_scout") taxScout = rate;
    if (t.key === "premios") premios = rate;
  }
  return { taxScout, premios, total: taxScout + premios };
}
