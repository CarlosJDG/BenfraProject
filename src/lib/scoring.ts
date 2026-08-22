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

/** LEVEL % = promedio de CLASS, ORAL y WRITTEN (cada uno en escala 0–100%) */
export function calculateLevelScorePercent(
  classScore: number | null,
  oralScore: number | null,
  writtenScore: number | null
): number | null {
  if (classScore == null || oralScore == null || writtenScore == null) return null;

  const classPct = (classScore / SCORE_LIMITS.classScore) * 100;
  const oralPct = (oralScore / SCORE_LIMITS.oralTotal) * 100;
  const writtenPct = (writtenScore / SCORE_LIMITS.written) * 100;

  return Math.round(((classPct + oralPct + writtenPct) / 3) * 100) / 100;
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
