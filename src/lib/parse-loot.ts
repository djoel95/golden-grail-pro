export function parseLootInput(raw: string): bigint {
  const cleaned = raw.replaceAll(".", "").replaceAll(",", "").replaceAll(/\s/g, "");
  if (!cleaned) return 0n;
  try {
    return BigInt(cleaned);
  } catch {
    return 0n;
  }
}
