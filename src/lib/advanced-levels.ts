import type { AcademicTrackId } from "@/lib/academic-tracks";
import type { ProgramGroupId } from "@/lib/program-groups";

/** Niveles BD del plan Inglés Avanzado (C1, 4 niveles). */
export const AVANZADO_DB_LEVELS = [19, 20, 21, 22] as const;
export const STANDARD_LEVEL_MAX = 18;
export const ENGLISH_ADVANCED_PROGRAM: ProgramGroupId = "english_advanced";

export function isAvanzadoDbLevel(levelNumber: number): boolean {
  return levelNumber >= 19 && levelNumber <= 22;
}

export function isStandardDbLevel(levelNumber: number): boolean {
  return levelNumber >= 1 && levelNumber <= STANDARD_LEVEL_MAX;
}

/** Número mostrado en certificación / reporte (1–4 para avanzado, 1–18 para el resto). */
export function certificationDisplayLevel(levelNumber: number): number {
  if (isAvanzadoDbLevel(levelNumber)) return levelNumber - 18;
  return levelNumber;
}

export function avanzadoDbLevelFromDisplay(displayLevel: number): number | null {
  if (displayLevel < 1 || displayLevel > 4) return null;
  return displayLevel + 18;
}

export function academicTrackForLevel(
  levelNumber: number,
  programGroup?: string | null
): AcademicTrackId {
  if (programGroup === ENGLISH_ADVANCED_PROGRAM || isAvanzadoDbLevel(levelNumber)) {
    return "avanzado";
  }
  return "intermedio-avanzado";
}

/** Si el Excel trae nivel 1–4 con programa avanzado, mapear a 19–22. */
export function resolveCourseLevelNumber(
  level: number,
  program: ProgramGroupId
): number {
  if (program === ENGLISH_ADVANCED_PROGRAM && level >= 1 && level <= 4) {
    return level + 18;
  }
  return level;
}

export function levelsForProgramGroup<T extends { level_number: number }>(
  levels: T[],
  programGroup: ProgramGroupId
): T[] {
  if (programGroup === ENGLISH_ADVANCED_PROGRAM) {
    return levels.filter((l) => isAvanzadoDbLevel(l.level_number));
  }
  return levels.filter((l) => isStandardDbLevel(l.level_number));
}
