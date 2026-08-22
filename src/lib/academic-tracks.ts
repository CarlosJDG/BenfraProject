/**
 * Trayectorias académicas oficiales Benfra (plantillas Julio).
 * CEFR de certificaciones DOCX — no inventar valores.
 */

export type AcademicTrackId = "intermedio-avanzado" | "avanzado" | "conversacional";

export type CertificationLevelRow = {
  /** Número mostrado en la certificación (1..N) */
  displayLevel: number;
  /** Nivel del plan de estudio en BD (null = solo certificación avanzada C1 sin mapa aún) */
  levelNumber: number | null;
  cefr: string;
};

export type AcademicTrack = {
  id: AcademicTrackId;
  label: string;
  description: string;
  /** Título del curso en la certificación */
  courseTitle: string;
  /** Equivalencia MCER en el texto legal */
  mcerLabel: string;
  /** “dieciocho (18)” / “cuatro (04)” */
  levelsCountPhrase: string;
  levels: CertificationLevelRow[];
};

/** CEFR oficial Certificación Intermedio-Avanzado (DOCX Julio) */
const INTERMEDIO_CEFR: Record<number, string> = {
  1: "A1",
  2: "A1",
  3: "A1",
  4: "A1",
  5: "A2",
  6: "A2",
  7: "A2",
  8: "A2",
  9: "A2",
  10: "B1",
  11: "B1",
  12: "B1",
  13: "B1",
  14: "B1",
  15: "B1",
  16: "B2",
  17: "B2",
  18: "B2",
};

export const ACADEMIC_TRACKS: Record<AcademicTrackId, AcademicTrack> = {
  "intermedio-avanzado": {
    id: "intermedio-avanzado",
    label: "Intermedio - Avanzado",
    description: "Certificación de aprobación — Inglés para adultos (18 niveles, hasta B2)",
    courseTitle: "INGLÉS PARA ADULTOS",
    mcerLabel: "B2 — UPPER INTERMEDIATE ENGLISH",
    levelsCountPhrase: "dieciocho (18)",
    levels: Array.from({ length: 18 }, (_, i) => {
      const n = i + 1;
      return { displayLevel: n, levelNumber: n, cefr: INTERMEDIO_CEFR[n] };
    }),
  },
  avanzado: {
    id: "avanzado",
    label: "Avanzado",
    description: "Certificación de aprobación — Inglés avanzado (4 niveles, C1)",
    courseTitle: "INGLÉS AVANZADO",
    mcerLabel: "C1 — ADVANCED ENGLISH",
    levelsCountPhrase: "cuatro (04)",
    // Plantilla oficial: 4 niveles C1 (curso avanzado independiente del plan 1–18)
    levels: [
      { displayLevel: 1, levelNumber: null, cefr: "C1" },
      { displayLevel: 2, levelNumber: null, cefr: "C1" },
      { displayLevel: 3, levelNumber: null, cefr: "C1" },
      { displayLevel: 4, levelNumber: null, cefr: "C1" },
    ],
  },
  conversacional: {
    id: "conversacional",
    label: "Conversacional",
    description: "Clases de inglés conversacional",
    courseTitle: "CONVERSATIONAL ENGLISH",
    mcerLabel: "",
    levelsCountPhrase: "",
    levels: [],
  },
};

export function isAcademicTrackId(value: string): value is AcademicTrackId {
  return value in ACADEMIC_TRACKS;
}

export function certificationCefr(levelNumber: number): string {
  return INTERMEDIO_CEFR[levelNumber] ?? "—";
}
