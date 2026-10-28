import type { SupabaseClient } from "@supabase/supabase-js";
import { composeFullName } from "@/lib/person-name";

export const RANKING_MIN_AVERAGE = 90;
export const RANKING_TOP_N = 5;
/** Zona horaria de publicación (medianoche día 1). */
export const RANKING_TIMEZONE = "America/Caracas";

export type RankingEntry = {
  rank: number;
  ciNormalized: string;
  fullName: string;
  levelNumber: number;
  averagePercent: number;
};

export type RankingPeriodView = {
  yearMonth: string;
  label: string;
  entries: RankingEntry[];
};

export type StudentAverageRow = {
  ciNormalized: string;
  fullName: string;
  levelNumber: number;
  averagePercent: number;
};

const MONTH_LABELS_ES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
] as const;

/** Etiqueta UI: "Septiembre 2026" */
export function formatRankingPeriodLabel(yearMonth: string): string {
  const [y, m] = yearMonth.split("-").map(Number);
  if (!y || !m || m < 1 || m > 12) return yearMonth;
  return `${MONTH_LABELS_ES[m - 1]} ${y}`;
}

function padMonth(n: number) {
  return String(n).padStart(2, "0");
}

/** Año-mes en America/Caracas. */
export function getCaracasYearMonth(date = new Date()): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: RANKING_TIMEZONE,
    year: "numeric",
    month: "numeric",
  }).formatToParts(date);
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  return { year, month };
}

/**
 * Periodo publicado: siempre el mes calendario anterior (en Caracas).
 * Ej. 28 oct 2026 → 2026-09; 1 nov 2026 00:00 → 2026-10.
 */
export function getPublishedYearMonth(date = new Date()): string {
  const { year, month } = getCaracasYearMonth(date);
  if (month === 1) return `${year - 1}-12`;
  return `${year}-${padMonth(month - 1)}`;
}

type LevelScore = { level: number; score: number };

type ScoreBucket = {
  fullName: string;
  levelScores: LevelScore[];
  firstNames?: string | null;
  paternalSurname?: string | null;
  maternalSurname?: string | null;
};

function displayName(bucket: ScoreBucket): string {
  const composed = composeFullName({
    firstNames: bucket.firstNames ?? "",
    paternalSurname: bucket.paternalSurname ?? "",
    maternalSurname: bucket.maternalSurname ?? "",
  });
  return composed || bucket.fullName;
}

/**
 * Julio: Top 5 por nivel (nota del nivel más alto con score),
 * no promedio de todos los niveles. Empate → mayor promedio en ese nivel.
 */
function pickLevelRanking(bucket: ScoreBucket): { levelNumber: number; averagePercent: number } | null {
  if (!bucket.levelScores.length) return null;
  const best = bucket.levelScores.reduce((a, b) => {
    if (b.level !== a.level) return b.level > a.level ? b : a;
    return b.score > a.score ? b : a;
  });
  return {
    levelNumber: best.level,
    averagePercent: Math.round(best.score * 10) / 10,
  };
}

/** Nota por nivel (nivel más alto) a partir de student_level_scores. */
export async function computeStudentAverages(
  admin: SupabaseClient
): Promise<StudentAverageRow[]> {
  const [{ data: scores }, { data: portals }, { data: students }] = await Promise.all([
    admin
      .from("student_level_scores")
      .select("ci_normalized, score_percent, level_number")
      .not("score_percent", "is", null),
    admin
      .from("student_portal")
      .select("ci_normalized, full_name, first_names, paternal_surname, maternal_surname"),
    admin
      .from("students")
      .select("ci, full_name, first_names, paternal_surname, maternal_surname"),
  ]);

  const byCi = new Map<string, ScoreBucket>();

  for (const portal of portals ?? []) {
    const ci = (portal.ci_normalized as string)?.trim();
    if (!ci) continue;
    byCi.set(ci, {
      fullName: portal.full_name as string,
      levelScores: [],
      firstNames: portal.first_names as string | null,
      paternalSurname: portal.paternal_surname as string | null,
      maternalSurname: portal.maternal_surname as string | null,
    });
  }

  for (const student of students ?? []) {
    const raw = (student.ci as string | null)?.trim();
    if (!raw) continue;
    const ci = raw.toUpperCase().replace(/[^0-9A-Z]/g, "");
    if (!ci) continue;
    const existing = byCi.get(ci);
    if (existing) {
      if (!existing.firstNames && student.first_names) {
        existing.firstNames = student.first_names as string;
        existing.paternalSurname = student.paternal_surname as string | null;
        existing.maternalSurname = student.maternal_surname as string | null;
      }
      continue;
    }
    byCi.set(ci, {
      fullName: student.full_name as string,
      levelScores: [],
      firstNames: student.first_names as string | null,
      paternalSurname: student.paternal_surname as string | null,
      maternalSurname: student.maternal_surname as string | null,
    });
  }

  for (const row of scores ?? []) {
    const ci = (row.ci_normalized as string)?.trim();
    if (!ci) continue;
    const pct = Number(row.score_percent);
    if (!Number.isFinite(pct)) continue;
    const level = Number(row.level_number);
    if (!Number.isFinite(level) || level < 1) continue;
    const bucket = byCi.get(ci) ?? {
      fullName: ci,
      levelScores: [],
    };
    bucket.levelScores.push({
      level,
      score: Math.max(0, Math.min(100, pct)),
    });
    byCi.set(ci, bucket);
  }

  const result: StudentAverageRow[] = [];
  for (const [ci, bucket] of byCi) {
    const picked = pickLevelRanking(bucket);
    if (!picked) continue;
    result.push({
      ciNormalized: ci,
      fullName: displayName(bucket),
      levelNumber: picked.levelNumber,
      averagePercent: picked.averagePercent,
    });
  }

  return result;
}

export function buildTop5FromAverages(averages: StudentAverageRow[]): RankingEntry[] {
  return averages
    .filter((a) => a.averagePercent >= RANKING_MIN_AVERAGE && a.averagePercent <= 100)
    .sort((a, b) => {
      // Métrica = nota del nivel (no promedio de todos). Empate → nivel más alto, luego nombre.
      if (b.averagePercent !== a.averagePercent) return b.averagePercent - a.averagePercent;
      if (b.levelNumber !== a.levelNumber) return b.levelNumber - a.levelNumber;
      return a.fullName.localeCompare(b.fullName, "es");
    })
    .slice(0, RANKING_TOP_N)
    .map((a, i) => ({
      rank: i + 1,
      ciNormalized: a.ciNormalized,
      fullName: a.fullName,
      levelNumber: a.levelNumber,
      averagePercent: a.averagePercent,
    }));
}

export async function publishRankingPeriod(
  admin: SupabaseClient,
  yearMonth: string
): Promise<RankingPeriodView> {
  const label = formatRankingPeriodLabel(yearMonth);
  const averages = await computeStudentAverages(admin);
  const top5 = buildTop5FromAverages(averages);

  await admin.from("ranking_periods").upsert(
    {
      year_month: yearMonth,
      label,
      published_at: new Date().toISOString(),
    },
    { onConflict: "year_month" }
  );

  await admin.from("ranking_entries").delete().eq("year_month", yearMonth);

  if (top5.length) {
    await admin.from("ranking_entries").insert(
      top5.map((e) => ({
        year_month: yearMonth,
        rank: e.rank,
        ci_normalized: e.ciNormalized,
        full_name: e.fullName,
        level_number: e.levelNumber,
        average_percent: e.averagePercent,
      }))
    );
  }

  return { yearMonth, label, entries: top5 };
}

async function loadPeriod(
  admin: SupabaseClient,
  yearMonth: string
): Promise<RankingPeriodView | null> {
  const { data: period } = await admin
    .from("ranking_periods")
    .select("year_month, label")
    .eq("year_month", yearMonth)
    .maybeSingle();

  if (!period) return null;

  const { data: entries } = await admin
    .from("ranking_entries")
    .select("rank, ci_normalized, full_name, level_number, average_percent")
    .eq("year_month", yearMonth)
    .order("rank", { ascending: true });

  return {
    yearMonth: period.year_month as string,
    label: period.label as string,
    entries: (entries ?? []).map((e) => ({
      rank: e.rank as number,
      ciNormalized: e.ci_normalized as string,
      fullName: e.full_name as string,
      levelNumber: Number(e.level_number) || 1,
      averagePercent: Number(e.average_percent),
    })),
  };
}

/**
 * Ranking del mes publicado (mes anterior en Caracas).
 * Recalcula y guarda snapshot al cargar para reflejar notas actuales;
 * el cron del día 1 sigue siendo la publicación oficial del periodo.
 */
export async function getCurrentPublishedRanking(
  admin: SupabaseClient,
  now = new Date()
): Promise<RankingPeriodView> {
  const yearMonth = getPublishedYearMonth(now);

  try {
    return await publishRankingPeriod(admin, yearMonth);
  } catch {
    const existing = await loadPeriod(admin, yearMonth);
    if (existing) return existing;
    const averages = await computeStudentAverages(admin);
    const top5 = buildTop5FromAverages(averages);
    return {
      yearMonth,
      label: formatRankingPeriodLabel(yearMonth),
      entries: top5,
    };
  }
}

export async function getRankingHistory(
  admin: SupabaseClient,
  limit = 24
): Promise<RankingPeriodView[]> {
  const { data: periods } = await admin
    .from("ranking_periods")
    .select("year_month, label")
    .order("year_month", { ascending: false })
    .limit(limit);

  if (!periods?.length) return [];

  const result: RankingPeriodView[] = [];
  for (const p of periods) {
    const loaded = await loadPeriod(admin, p.year_month as string);
    if (loaded) result.push(loaded);
  }
  return result;
}
