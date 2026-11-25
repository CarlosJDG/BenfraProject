import type { SupabaseClient } from "@supabase/supabase-js";
import { composeFullName } from "@/lib/person-name";
import { normalizeDocumentId } from "@/lib/identity";

export const RANKING_MIN_AVERAGE = 90;
export const RANKING_TOP_N = 10;
/** Bloques de paginación para Medal of Honor institucional (director). Julio nov 2026: de 5 en 5. */
export const INSTITUTION_PAGE_SIZE = 5;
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

const MONTH_LABELS_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/** Etiqueta UI oficial (inglés): "September 2026" */
export function formatRankingPeriodLabel(yearMonth: string): string {
  const [y, m] = yearMonth.split("-").map(Number);
  if (!y || !m || m < 1 || m > 12) return yearMonth;
  return `${MONTH_LABELS_EN[m - 1]} ${y}`;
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

export function toCaracasYearMonth(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const { year, month } = getCaracasYearMonth(d);
  return `${year}-${padMonth(month)}`;
}

/**
 * Mes cerrado (historial / cron día 1): mes calendario anterior en Caracas.
 * Ej. 24 nov 2026 → 2026-10.
 */
export function getPublishedYearMonth(date = new Date()): string {
  const { year, month } = getCaracasYearMonth(date);
  if (month === 1) return `${year - 1}-12`;
  return `${year}-${padMonth(month - 1)}`;
}

/**
 * Medal of Honor en vivo: mes Caracas actual (ej. 24 nov → November 2026).
 * Julio nov 2026: el tablero debe reflejar el mes en curso, no el anterior.
 */
export function getLiveYearMonth(date = new Date()): string {
  const { year, month } = getCaracasYearMonth(date);
  return `${year}-${padMonth(month)}`;
}

type LevelScore = { level: number; score: number; at?: string };

type ScoreBucket = {
  fullName: string;
  levelScores: LevelScore[];
  /** Nivel del grupo activo (matrícula real, no FLOTANTES). */
  enrolledLevel?: number;
  /** false = FLOTANTES / sin grupo confiable → no usar esa matrícula para MOH. */
  enrolledTrusted?: boolean;
  firstNames?: string | null;
  paternalSurname?: string | null;
  maternalSurname?: string | null;
};

function emptyBucket(fullName: string): ScoreBucket {
  return { fullName, levelScores: [] };
}

function displayName(bucket: ScoreBucket): string {
  const composed = composeFullName({
    firstNames: bucket.firstNames ?? "",
    paternalSurname: bucket.paternalSurname ?? "",
    maternalSurname: bucket.maternalSurname ?? "",
  });
  return composed || bucket.fullName;
}

function isFlotanteSchedule(schedule: string | null | undefined): boolean {
  return /flotante/i.test(schedule ?? "");
}

/**
 * Medal of Honor (Julio 24 nov 2026):
 * Solo la nota del nivel que está cursando ahora (grupo activo real).
 * FLOTANTES no entran al tablero en vivo (contaminaban con 100% de nivel 1).
 * Historial (sin matrícula aplicada): nivel más alto con score.
 */
function pickLevelRanking(
  bucket: ScoreBucket
): { levelNumber: number; averagePercent: number } | null {
  if (!bucket.levelScores.length) return null;

  const enrolled = bucket.enrolledLevel;
  const trusted = bucket.enrolledTrusted === true && enrolled != null && enrolled >= 1;

  if (trusted) {
    const atEnrolled = bucket.levelScores.find((s) => s.level === enrolled);
    if (!atEnrolled) return null;
    return {
      levelNumber: enrolled,
      averagePercent: Math.round(atEnrolled.score * 10) / 10,
    };
  }

  // Matrícula solo FLOTANTES → fuera del ranking en vivo
  if (bucket.enrolledTrusted === false) return null;

  // Historial / sin fila de matrícula: nivel más alto con score
  const best = bucket.levelScores.reduce((a, b) => {
    if (b.level !== a.level) return b.level > a.level ? b : a;
    return b.score > a.score ? b : a;
  });
  return {
    levelNumber: best.level,
    averagePercent: Math.round(best.score * 10) / 10,
  };
}

function rowsFromBuckets(byCi: Map<string, ScoreBucket>): StudentAverageRow[] {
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

/** PostgREST corta en 1000 filas: hay que paginar (hoy ~1010 notas). */
async function fetchAllRows<T extends Record<string, unknown>>(
  admin: SupabaseClient,
  table: string,
  select: string,
  opts?: { notNull?: string; order?: string }
): Promise<T[]> {
  const pageSize = 500;
  const rows: T[] = [];
  let from = 0;

  for (;;) {
    let query = admin.from(table).select(select).range(from, from + pageSize - 1);
    if (opts?.notNull) query = query.not(opts.notNull, "is", null);
    if (opts?.order) query = query.order(opts.order, { ascending: true });

    const { data, error } = await query;
    if (error || !data?.length) break;
    rows.push(...(data as unknown as T[]));
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return rows;
}

async function loadNameMaps(admin: SupabaseClient) {
  const [portals, students] = await Promise.all([
    fetchAllRows<{
      ci_normalized: string;
      full_name: string;
      first_names: string | null;
      paternal_surname: string | null;
      maternal_surname: string | null;
    }>(admin, "student_portal", "ci_normalized, full_name, first_names, paternal_surname, maternal_surname"),
    fetchAllRows<{
      ci: string | null;
      full_name: string;
      first_names: string | null;
      paternal_surname: string | null;
      maternal_surname: string | null;
    }>(admin, "students", "ci, full_name, first_names, paternal_surname, maternal_surname"),
  ]);

  const byCi = new Map<string, ScoreBucket>();

  for (const portal of portals) {
    const ci = portal.ci_normalized?.trim();
    if (!ci) continue;
    byCi.set(ci, {
      fullName: portal.full_name,
      levelScores: [],
      firstNames: portal.first_names,
      paternalSurname: portal.paternal_surname,
      maternalSurname: portal.maternal_surname,
    });
  }

  for (const student of students) {
    const ci = normalizeDocumentId(student.ci ?? "");
    if (!ci) continue;
    const existing = byCi.get(ci);
    if (existing) {
      if (!existing.firstNames && student.first_names) {
        existing.firstNames = student.first_names;
        existing.paternalSurname = student.paternal_surname;
        existing.maternalSurname = student.maternal_surname;
      }
      continue;
    }
    byCi.set(ci, {
      fullName: student.full_name,
      levelScores: [],
      firstNames: student.first_names,
      paternalSurname: student.paternal_surname,
      maternalSurname: student.maternal_surname,
    });
  }

  return byCi;
}

type EnrollmentInfo = { level: number; trusted: boolean };

/**
 * Matrícula activa por CI. FLOTANTES no cuenta como nivel “cursando”
 * (Julio: contaminaban el Top 10 con 100% de nivel 1 fantasma).
 */
async function loadEnrolledLevels(
  admin: SupabaseClient
): Promise<Map<string, EnrollmentInfo>> {
  const map = new Map<string, EnrollmentInfo>();
  const pageSize = 500;
  let from = 0;

  for (;;) {
    const { data, error } = await admin
      .from("students")
      .select("ci, courses!inner(level_number, is_active, schedule_time)")
      .range(from, from + pageSize - 1);

    if (error || !data?.length) break;

    for (const row of data) {
      const ci = normalizeDocumentId((row.ci as string | null) ?? "");
      if (!ci) continue;
      const courseRaw = row.courses as
        | { level_number: number; is_active: boolean; schedule_time: string | null }
        | {
            level_number: number;
            is_active: boolean;
            schedule_time: string | null;
          }[]
        | null;
      const course = Array.isArray(courseRaw) ? courseRaw[0] : courseRaw;
      if (!course || course.is_active === false) continue;
      const level = Number(course.level_number);
      if (!Number.isFinite(level) || level < 1) continue;
      const trusted = !isFlotanteSchedule(course.schedule_time);
      const prev = map.get(ci);
      if (!prev) {
        map.set(ci, { level, trusted });
        continue;
      }
      // Preferir siempre un grupo real sobre FLOTANTES
      if (trusted && !prev.trusted) {
        map.set(ci, { level, trusted });
        continue;
      }
      if (trusted === prev.trusted && level > prev.level) {
        map.set(ci, { level, trusted });
      }
    }

    if (data.length < pageSize) break;
    from += pageSize;
  }

  return map;
}

function applyEnrolledLevels(
  byCi: Map<string, ScoreBucket>,
  enrolled: Map<string, EnrollmentInfo>
) {
  for (const [ci, info] of enrolled) {
    const bucket = byCi.get(ci);
    if (!bucket) continue;
    bucket.enrolledLevel = info.level;
    bucket.enrolledTrusted = info.trusted;
  }
}

/** Snapshot actual (récord académico + nivel de matrícula) — mes en curso. */
export async function computeStudentAverages(
  admin: SupabaseClient
): Promise<StudentAverageRow[]> {
  const byCi = await loadNameMaps(admin);
  const scores = await fetchAllRows<{
    ci_normalized: string;
    score_percent: number | null;
    level_number: number | null;
    display_level: number | null;
    updated_at: string | null;
    created_at: string | null;
  }>(
    admin,
    "student_level_scores",
    "ci_normalized, score_percent, level_number, display_level, updated_at, created_at",
    { notNull: "score_percent", order: "ci_normalized" }
  );

  for (const row of scores) {
    const ci = row.ci_normalized?.trim();
    if (!ci) continue;
    const pct = Number(row.score_percent);
    if (!Number.isFinite(pct)) continue;
    const level = Number(row.level_number ?? row.display_level);
    if (!Number.isFinite(level) || level < 1) continue;
    const at = row.updated_at || row.created_at || undefined;
    const bucket = byCi.get(ci) ?? emptyBucket(ci);
    const existingIdx = bucket.levelScores.findIndex((s) => s.level === level);
    const next = {
      level,
      score: Math.max(0, Math.min(100, pct)),
      at,
    };
    if (existingIdx >= 0) {
      const prev = bucket.levelScores[existingIdx];
      if (!prev.at || !at || at >= prev.at) {
        bucket.levelScores[existingIdx] = next;
      }
    } else {
      bucket.levelScores.push(next);
    }
    byCi.set(ci, bucket);
  }

  applyEnrolledLevels(byCi, await loadEnrolledLevels(admin));
  return rowsFromBuckets(byCi);
}

type SubmittedScoreRow = {
  yearMonth: string;
  ci: string;
  fullName: string;
  firstNames: string | null;
  paternalSurname: string | null;
  maternalSurname: string | null;
  level: number;
  score: number;
  submittedAt: string;
};

type ReportEmbed = {
  level_number: number;
  submitted_at: string | null;
  status: string;
  report_entries: Array<{
    level_score_percent: number | null;
    students:
      | {
          ci: string | null;
          full_name: string;
          first_names: string | null;
          paternal_surname: string | null;
          maternal_surname: string | null;
        }
      | Array<{
          ci: string | null;
          full_name: string;
          first_names: string | null;
          paternal_surname: string | null;
          maternal_surname: string | null;
        }>
      | null;
  }> | null;
};

/**
 * Notas históricas: informes enviados + récord académico (created_at),
 * para poder completar Top 10 en el historial.
 */
async function loadSubmittedScoreRows(admin: SupabaseClient): Promise<SubmittedScoreRow[]> {
  const rows: SubmittedScoreRow[] = [];
  const pageSize = 500;
  let from = 0;

  for (;;) {
    const { data: reports, error } = await admin
      .from("reports")
      .select(
        `
      level_number,
      submitted_at,
      status,
      report_entries (
        level_score_percent,
        students (
          ci,
          full_name,
          first_names,
          paternal_surname,
          maternal_surname
        )
      )
    `
      )
      .eq("status", "submitted")
      .not("submitted_at", "is", null)
      .order("submitted_at", { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) break;
    const batch = (reports ?? []) as ReportEmbed[];
    if (!batch.length) break;

    for (const report of batch) {
      const submittedAt = report.submitted_at;
      if (!submittedAt) continue;
      const level = Number(report.level_number);
      if (!Number.isFinite(level) || level < 1) continue;
      const yearMonth = toCaracasYearMonth(submittedAt);

      for (const entry of report.report_entries ?? []) {
        if (entry.level_score_percent == null) continue;
        const pct = Number(entry.level_score_percent);
        if (!Number.isFinite(pct)) continue;
        const studentRaw = entry.students;
        const student = Array.isArray(studentRaw) ? studentRaw[0] : studentRaw;
        const ci = normalizeDocumentId(student?.ci ?? "");
        if (!ci) continue;
        rows.push({
          yearMonth,
          ci,
          fullName: student?.full_name ?? ci,
          firstNames: student?.first_names ?? null,
          paternalSurname: student?.paternal_surname ?? null,
          maternalSurname: student?.maternal_surname ?? null,
          level,
          score: Math.max(0, Math.min(100, pct)),
          submittedAt,
        });
      }
    }

    if (batch.length < pageSize) break;
    from += pageSize;
  }

  // Récord académico: aporta notas importadas / sync que no estén solo en un informe
  const nameMap = await loadNameMaps(admin);
  const scores = await fetchAllRows<{
    ci_normalized: string;
    score_percent: number | null;
    level_number: number | null;
    display_level: number | null;
    created_at: string | null;
    updated_at: string | null;
  }>(
    admin,
    "student_level_scores",
    "ci_normalized, score_percent, level_number, display_level, created_at, updated_at",
    { notNull: "score_percent", order: "ci_normalized" }
  );

  for (const row of scores) {
    const ci = row.ci_normalized?.trim();
    if (!ci) continue;
    const pct = Number(row.score_percent);
    if (!Number.isFinite(pct)) continue;
    const level = Number(row.level_number ?? row.display_level);
    if (!Number.isFinite(level) || level < 1) continue;
    const at = row.updated_at || row.created_at;
    if (!at) continue;
    const bucket = nameMap.get(ci);
    rows.push({
      yearMonth: toCaracasYearMonth(at),
      ci,
      fullName: bucket ? displayName(bucket) : ci,
      firstNames: bucket?.firstNames ?? null,
      paternalSurname: bucket?.paternalSurname ?? null,
      maternalSurname: bucket?.maternalSurname ?? null,
      level,
      score: Math.max(0, Math.min(100, pct)),
      submittedAt: at,
    });
  }

  return rows;
}

/**
 * Snapshot a fin de mes: todas las notas enviadas hasta ese yearMonth (inclusive).
 * Así el historial puede llenar Top 10 con el récord acumulado, no solo lo del mes.
 */
export function computeAveragesAsOfMonth(
  rows: SubmittedScoreRow[],
  yearMonth: string
): StudentAverageRow[] {
  const byCi = new Map<string, ScoreBucket>();

  for (const row of rows) {
    if (row.yearMonth > yearMonth) continue;
    const bucket =
      byCi.get(row.ci) ??
      ({
        fullName: row.fullName,
        levelScores: [],
        firstNames: row.firstNames,
        paternalSurname: row.paternalSurname,
        maternalSurname: row.maternalSurname,
      } satisfies ScoreBucket);

    if (!bucket.firstNames && row.firstNames) {
      bucket.firstNames = row.firstNames;
      bucket.paternalSurname = row.paternalSurname;
      bucket.maternalSurname = row.maternalSurname;
      bucket.fullName = row.fullName;
    }

    // Mismo nivel: queda el envío más reciente hasta ese mes
    const existingIdx = bucket.levelScores.findIndex((s) => s.level === row.level);
    if (existingIdx >= 0) {
      const prev = bucket.levelScores[existingIdx];
      if (!prev.at || row.submittedAt >= prev.at) {
        bucket.levelScores[existingIdx] = {
          level: row.level,
          score: row.score,
          at: row.submittedAt,
        };
      }
    } else {
      bucket.levelScores.push({
        level: row.level,
        score: row.score,
        at: row.submittedAt,
      });
    }
    byCi.set(row.ci, bucket);
  }

  return rowsFromBuckets(byCi);
}

function sortAverages(averages: StudentAverageRow[]): StudentAverageRow[] {
  return averages.slice().sort((a, b) => {
    if (b.averagePercent !== a.averagePercent) return b.averagePercent - a.averagePercent;
    if (b.levelNumber !== a.levelNumber) return b.levelNumber - a.levelNumber;
    return a.fullName.localeCompare(b.fullName, "es");
  });
}

/** Top N con promedio ≥ 90% (Medal of Honor para estudiante/profesor + Records). */
export function buildTop5FromAverages(averages: StudentAverageRow[]): RankingEntry[] {
  return sortAverages(
    averages.filter((a) => a.averagePercent >= RANKING_MIN_AVERAGE && a.averagePercent <= 100)
  )
    .slice(0, RANKING_TOP_N)
    .map((a, i) => ({
      rank: i + 1,
      ciNormalized: a.ciNormalized,
      fullName: a.fullName,
      levelNumber: a.levelNumber,
      averagePercent: a.averagePercent,
    }));
}

/** Toda la institución, sin filtro 90% ni tope Top 10 (vista director). */
export function buildInstitutionRankingFromAverages(
  averages: StudentAverageRow[]
): RankingEntry[] {
  return sortAverages(
    averages.filter((a) => a.averagePercent >= 0 && a.averagePercent <= 100)
  ).map((a, i) => ({
    rank: i + 1,
    ciNormalized: a.ciNormalized,
    fullName: a.fullName,
    levelNumber: a.levelNumber,
    averagePercent: a.averagePercent,
  }));
}

export async function getInstitutionMedalOfHonor(
  admin: SupabaseClient,
  now = new Date()
): Promise<RankingPeriodView> {
  const yearMonth = getLiveYearMonth(now);
  const averages = await computeStudentAverages(admin);
  return {
    yearMonth,
    label: formatRankingPeriodLabel(yearMonth),
    entries: buildInstitutionRankingFromAverages(averages),
  };
}

async function savePeriod(
  admin: SupabaseClient,
  yearMonth: string,
  top5: RankingEntry[]
): Promise<RankingPeriodView> {
  const label = formatRankingPeriodLabel(yearMonth);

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

export async function publishRankingPeriod(
  admin: SupabaseClient,
  yearMonth: string,
  averages?: StudentAverageRow[]
): Promise<RankingPeriodView> {
  const rows = averages ?? (await computeStudentAverages(admin));
  const top5 = buildTop5FromAverages(rows);
  return savePeriod(admin, yearMonth, top5);
}

/**
 * Publica un mes con snapshot acumulado a fin de ese mes.
 * Si no llega a Top 10, completa cupos con récord académico actual (sin pisar los del mes).
 */
export async function publishRankingPeriodFromReports(
  admin: SupabaseClient,
  yearMonth: string,
  allSubmitted: SubmittedScoreRow[],
  fallbackCurrent?: StudentAverageRow[]
): Promise<RankingPeriodView | null> {
  const asOf = computeAveragesAsOfMonth(allSubmitted, yearMonth);
  let topN = buildTop5FromAverages(asOf);

  if (topN.length < RANKING_TOP_N && fallbackCurrent?.length) {
    const taken = new Set(topN.map((e) => e.ciNormalized));
    const extras = buildTop5FromAverages(fallbackCurrent).filter(
      (e) => !taken.has(e.ciNormalized)
    );
    topN = [...topN, ...extras]
      .slice(0, RANKING_TOP_N)
      .map((e, i) => ({ ...e, rank: i + 1 }));
  }

  if (!topN.length) return null;
  return savePeriod(admin, yearMonth, topN);
}

/**
 * Reconstruye TODO el historial (borra snapshots previos y regenera Top 10).
 * Meses cerrados ≤ mes anterior; mes en curso = snapshot en vivo.
 */
export async function ensureRankingHistoryBackfill(
  admin: SupabaseClient,
  now = new Date()
): Promise<string[]> {
  const locked = getPublishedYearMonth(now);
  const live = getLiveYearMonth(now);
  const submitted = await loadSubmittedScoreRows(admin);
  const currentAverages = await computeStudentAverages(admin);
  const months = [...new Set(submitted.map((r) => r.yearMonth))]
    .filter((ym) => ym <= locked)
    .sort();

  // Limpia snapshots viejos (Top 5) — cascade borra entries
  const { error: delErr } = await admin
    .from("ranking_periods")
    .delete()
    .gte("year_month", "2000-01");
  if (delErr) {
    await admin.from("ranking_entries").delete().gte("year_month", "2000-01");
    await admin.from("ranking_periods").delete().gte("year_month", "2000-01");
  }

  const built: string[] = [];
  for (const ym of months) {
    const view = await publishRankingPeriodFromReports(
      admin,
      ym,
      submitted,
      currentAverages
    );
    if (view) built.push(ym);
  }

  // Mes en curso: récord + informes + matrícula (Top 10 en vivo)
  await publishRankingPeriod(admin, live, currentAverages);
  if (!built.includes(live)) built.push(live);

  return built;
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
 * Ranking en vivo del mes Caracas actual (Medal of Honor Top 10).
 */
export async function getCurrentPublishedRanking(
  admin: SupabaseClient,
  now = new Date()
): Promise<RankingPeriodView> {
  const yearMonth = getLiveYearMonth(now);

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

function padEntriesToTopN(
  entries: RankingEntry[],
  fallback: RankingEntry[]
): RankingEntry[] {
  if (entries.length >= RANKING_TOP_N) {
    return entries.slice(0, RANKING_TOP_N).map((e, i) => ({ ...e, rank: i + 1 }));
  }
  const taken = new Set(entries.map((e) => e.ciNormalized));
  const extras = fallback.filter((e) => !taken.has(e.ciNormalized));
  return [...entries, ...extras]
    .slice(0, RANKING_TOP_N)
    .map((e, i) => ({ ...e, rank: i + 1 }));
}

export async function getRankingHistory(
  admin: SupabaseClient,
  limit = 24
): Promise<RankingPeriodView[]> {
  const currentTop = buildTop5FromAverages(await computeStudentAverages(admin));

  try {
    await ensureRankingHistoryBackfill(admin);
  } catch {
    // Si falla el backfill, igual intentamos leer / completar lo guardado
  }

  const { data: periods } = await admin
    .from("ranking_periods")
    .select("year_month, label")
    .order("year_month", { ascending: false })
    .limit(limit);

  if (!periods?.length) {
    // Al menos el mes en curso con Top 10 actual
    const ym = getLiveYearMonth();
    const view = await savePeriod(admin, ym, currentTop);
    return [view];
  }

  const result: RankingPeriodView[] = [];
  for (const p of periods) {
    const loaded = await loadPeriod(admin, p.year_month as string);
    if (!loaded) continue;
    const padded = padEntriesToTopN(loaded.entries, currentTop);
    if (padded.length !== loaded.entries.length) {
      await savePeriod(admin, loaded.yearMonth, padded);
    }
    result.push({ ...loaded, entries: padded });
  }
  return result;
}
