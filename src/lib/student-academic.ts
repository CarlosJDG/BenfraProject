import type { SupabaseClient } from "@supabase/supabase-js";
import { ACADEMIC_TRACKS, type AcademicTrackId } from "@/lib/academic-tracks";
import { isAvanzadoDbLevel, isStandardDbLevel } from "@/lib/advanced-levels";
import { normalizeDocumentId } from "@/lib/identity";
import { findStudentsByDocument } from "@/lib/student-portal";
import type { StudentReportItem } from "@/lib/student-portal";

export type LevelScoreRow = {
  displayLevel: number;
  levelNumber: number | null;
  cefr: string;
  score: number | null;
  bookName: string | null;
  submittedAt: string | null;
  reportId: string | null;
};

export type AcademicRecord = {
  trackId: AcademicTrackId;
  trackLabel: string;
  courseTitle: string;
  mcerLabel: string;
  levelsCountPhrase: string;
  rows: LevelScoreRow[];
  average: number | null;
};

export type ConversationalSessionRow = {
  id: string;
  sessionDate: string;
  topic: string;
  dynamic: string | null;
  classNumber: number | null;
  hasPerformance: boolean;
};

export type ConversationalPerformance = {
  sessionId: string;
  topic: string;
  sessionDate: string;
  classNumber: number | null;
  fluency: number | null;
  accuracy: number | null;
  selfConfidence: number | null;
  grammar: number | null;
  pronunciation: number | null;
};

function scoreByLevel(reports: StudentReportItem[]): Map<number, StudentReportItem> {
  const map = new Map<number, StudentReportItem>();
  for (const r of reports) {
    const existing = map.get(r.levelNumber);
    if (!existing) {
      map.set(r.levelNumber, r);
      continue;
    }
    const a = r.submittedAt ? new Date(r.submittedAt).getTime() : 0;
    const b = existing.submittedAt ? new Date(existing.submittedAt).getTime() : 0;
    if (a >= b) map.set(r.levelNumber, r);
  }
  return map;
}

function reportsForTrack(
  trackId: AcademicTrackId,
  reports: StudentReportItem[]
): StudentReportItem[] {
  if (trackId === "avanzado") {
    return reports.filter(
      (r) => r.programGroup === "english_advanced" || isAvanzadoDbLevel(r.levelNumber)
    );
  }
  if (trackId === "intermedio-avanzado") {
    return reports.filter((r) => isStandardDbLevel(r.levelNumber));
  }
  return [];
}

export function buildAcademicRecord(
  trackId: AcademicTrackId,
  reports: StudentReportItem[],
  historical: { display_level: number; score_percent: number | null }[] = []
): AcademicRecord {
  const track = ACADEMIC_TRACKS[trackId];
  const byLevel = scoreByLevel(reportsForTrack(trackId, reports));
  const histByDisplay = new Map(
    historical.map((h) => [h.display_level, h.score_percent])
  );

  const rows: LevelScoreRow[] = track.levels.map((level) => {
    const hit = level.levelNumber != null ? byLevel.get(level.levelNumber) : undefined;
    const histScore = histByDisplay.get(level.displayLevel);
    return {
      displayLevel: level.displayLevel,
      levelNumber: level.levelNumber,
      cefr: level.cefr,
      score: hit?.levelScorePercent ?? histScore ?? null,
      bookName: hit?.bookName ?? null,
      submittedAt: hit?.submittedAt ?? null,
      reportId: hit?.reportId ?? null,
    };
  });

  const scored = rows.filter((r) => r.score != null).map((r) => r.score as number);
  const average =
    scored.length > 0
      ? Math.round((scored.reduce((a, b) => a + b, 0) / scored.length) * 10) / 10
      : null;

  return {
    trackId,
    trackLabel: track.label,
    courseTitle: track.courseTitle,
    mcerLabel: track.mcerLabel,
    levelsCountPhrase: track.levelsCountPhrase,
    rows,
    average,
  };
}

export async function getHistoricalLevelScores(
  supabase: SupabaseClient,
  ci: string,
  track: AcademicTrackId
) {
  const normalized = normalizeDocumentId(ci);
  const { data, error } = await supabase
    .from("student_level_scores")
    .select("display_level, score_percent, level_number")
    .eq("ci_normalized", normalized)
    .eq("track", track);

  if (error) return [];
  return data ?? [];
}

export async function getConversationalSessions(
  supabase: SupabaseClient,
  documentId: string
): Promise<ConversationalSessionRow[]> {
  const matches = await findStudentsByDocument(supabase, documentId);
  const studentIds = matches.map((s) => s.id);
  if (!studentIds.length) return [];

  const { data: performances } = await supabase
    .from("conversational_performance")
    .select(
      `
      student_id,
      conversational_sessions!inner (
        id,
        session_date,
        topic,
        dynamic,
        class_number
      )
    `
    )
    .in("student_id", studentIds);

  if (!performances?.length) return [];

  const seen = new Map<string, ConversationalSessionRow>();
  for (const row of performances) {
    const raw = row.conversational_sessions;
    const session = (Array.isArray(raw) ? raw[0] : raw) as {
      id: string;
      session_date: string;
      topic: string;
      dynamic: string | null;
      class_number: number | null;
    };
    if (!session?.id || seen.has(session.id)) continue;
    seen.set(session.id, {
      id: session.id,
      sessionDate: session.session_date,
      topic: session.topic,
      dynamic: session.dynamic,
      classNumber: session.class_number,
      hasPerformance: true,
    });
  }

  return [...seen.values()].sort(
    (a, b) => new Date(b.sessionDate).getTime() - new Date(a.sessionDate).getTime()
  );
}

export async function getConversationalPerformance(
  supabase: SupabaseClient,
  documentId: string,
  sessionId: string
): Promise<ConversationalPerformance | null> {
  const matches = await findStudentsByDocument(supabase, documentId);
  const studentIds = matches.map((s) => s.id);
  if (!studentIds.length) return null;

  const { data } = await supabase
    .from("conversational_performance")
    .select(
      `
      fluency,
      accuracy,
      self_confidence,
      grammar,
      pronunciation,
      conversational_sessions!inner (
        id,
        session_date,
        topic,
        class_number
      )
    `
    )
    .eq("session_id", sessionId)
    .in("student_id", studentIds)
    .maybeSingle();

  if (!data) return null;

  const raw = data.conversational_sessions;
  const session = (Array.isArray(raw) ? raw[0] : raw) as {
    id: string;
    session_date: string;
    topic: string;
    class_number: number | null;
  };

  return {
    sessionId: session.id,
    topic: session.topic,
    sessionDate: session.session_date,
    classNumber: session.class_number,
    fluency: data.fluency as number | null,
    accuracy: data.accuracy as number | null,
    selfConfidence: data.self_confidence as number | null,
    grammar: data.grammar != null ? Number(data.grammar) : null,
    pronunciation: data.pronunciation != null ? Number(data.pronunciation) : null,
  };
}

export type StudentCourseInfo = {
  programGroup: string;
  scheduleTime: string;
  levelNumber: number;
  bookName: string;
};

export type LatestReportEntry = {
  report: StudentReportItem;
  classPerformanceScore: number | null;
  finalOralGrade: number | null;
  finalWrittenGrade: number | null;
};

export async function getLatestReportEntry(
  supabase: SupabaseClient,
  documentId: string,
  reports: StudentReportItem[]
): Promise<LatestReportEntry | null> {
  const latest = reports[0];
  if (!latest) return null;

  const matches = await findStudentsByDocument(supabase, documentId);
  const studentIds = matches.map((s) => s.id);
  if (!studentIds.length) {
    return {
      report: latest,
      classPerformanceScore: null,
      finalOralGrade: null,
      finalWrittenGrade: null,
    };
  }

  const { data: entry } = await supabase
    .from("report_entries")
    .select("class_performance_score, final_oral_grade, final_written_grade")
    .eq("report_id", latest.reportId)
    .in("student_id", studentIds)
    .maybeSingle();

  return {
    report: latest,
    classPerformanceScore: (entry?.class_performance_score as number | null) ?? null,
    finalOralGrade: (entry?.final_oral_grade as number | null) ?? null,
    finalWrittenGrade: (entry?.final_written_grade as number | null) ?? null,
  };
}

export async function getStudentCourseInfo(
  supabase: SupabaseClient,
  documentId: string
): Promise<StudentCourseInfo | null> {
  const matches = await findStudentsByDocument(supabase, documentId);
  if (!matches.length) return null;

  const { data: course } = await supabase
    .from("courses")
    .select(
      `
      program_group,
      schedule_time,
      level_number,
      levels ( book_name )
    `
    )
    .eq("id", matches[0].course_id)
    .maybeSingle();

  if (!course) return null;

  const levels = course.levels as { book_name: string } | { book_name: string }[] | null;
  const levelRow = Array.isArray(levels) ? levels[0] : levels;

  return {
    programGroup: course.program_group as string,
    scheduleTime: course.schedule_time as string,
    levelNumber: course.level_number as number,
    bookName: levelRow?.book_name ?? "—",
  };
}
