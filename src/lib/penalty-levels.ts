/** Montos fijos del Excel (columna E en Jugadores). */
export const PENALTY_LEVELS = {
  "Nivel 1": 500_000n,
  "Nivel 2": 3_000_000n,
  "Nivel 3": 6_000_000n,
  "Nivel 4": 1_000_000n,
} as const;

export type PenaltyLevelKey = keyof typeof PENALTY_LEVELS;

export const PENALTY_LEVEL_OPTIONS = Object.keys(PENALTY_LEVELS) as PenaltyLevelKey[];

export function amountForPenaltyLevel(level: string): bigint | null {
  if (level in PENALTY_LEVELS) {
    return PENALTY_LEVELS[level as PenaltyLevelKey];
  }
  return null;
}
