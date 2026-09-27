export const PROGRAM_GROUPS = [
  { id: "english_for_kids", label: "English for Kids" },
  { id: "english_junior", label: "English Junior" },
  { id: "english_for_teens", label: "English for Teens" },
  { id: "english_for_teens_and_adults", label: "English for Teens and Adults" },
  { id: "english_advanced", label: "Inglés avanzado" },
] as const;

export type ProgramGroupId = (typeof PROGRAM_GROUPS)[number]["id"];

export const TAGLINE = "Saber inglés te permitirá destacar del resto…";

/** Mensaje de bienvenida bajo el logo (panel profesor / director) */
export const TEAM_GREETING_LINES = [
  "Thank you for being part of our team!",
  "Your dedication truly makes a difference.",
] as const;

export function programGroupLabel(id: string | null | undefined): string {
  return PROGRAM_GROUPS.find((g) => g.id === id)?.label ?? "—";
}
