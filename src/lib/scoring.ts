/** Límites de calificación según formato Benfra */

export const SCORE_LIMITS = {
  oralTestPart: 30,
  oralTotal: 90,
  classScore: 10,
  written: 100,
} as const;

export function sumOralTest(
  part1: number | null,
  part2: number | null,
  part3: number | null
): number | null {
  if (part1 == null && part2 == null && part3 == null) return null;
  return (part1 ?? 0) + (part2 ?? 0) + (part3 ?? 0);
}

/**
 * LEVEL % = (CLASS + ORAL + WRITTEN) / 2
 * Ejemplo Julio: 90 + 10 + 90 = 190 → 190 / 2 = 95%
 */
export function calculateLevelScorePercent(
  classScore: number | null,
  oralScore: number | null,
  writtenScore: number | null
): number | null {
  if (classScore == null || oralScore == null || writtenScore == null) return null;

  const total = classScore + oralScore + writtenScore;
  return Math.round((total / 2) * 100) / 100;
}

export function calculateResultStatus(
  levelScore: number | null,
  passingThreshold: number
): "aprobado" | "en_riesgo" | "reprobado" | null {
  if (levelScore == null) return null;
  if (levelScore >= passingThreshold) return "aprobado";
  if (levelScore >= passingThreshold - 10) return "en_riesgo";
  return "reprobado";
}

export function clampScore(value: number, max: number): number {
  return Math.min(max, Math.max(0, value));
}
