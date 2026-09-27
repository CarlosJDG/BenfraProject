import { PROGRAM_GROUPS, type ProgramGroupId } from "@/lib/program-groups";

export function resolveProgramGroupId(raw: string): ProgramGroupId | null {
  const value = raw.trim().toLowerCase();
  if (!value) return null;

  const byId = PROGRAM_GROUPS.find((g) => g.id === value);
  if (byId) return byId.id;

  const slug = value.replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  const bySlug = PROGRAM_GROUPS.find((g) => g.id === slug);
  if (bySlug) return bySlug.id;

  const byLabel = PROGRAM_GROUPS.find((g) => g.label.toLowerCase() === value);
  if (byLabel) return byLabel.id;

  if (
    value.includes("avanzado") ||
    value.includes("advanced") ||
    value === "ingles_avanzado" ||
    value === "inglés_avanzado"
  ) {
    return "english_advanced";
  }

  return null;
}

export function parseLevelNumber(raw: string): number | null {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return Number.isFinite(n) && n > 0 ? n : null;
}
