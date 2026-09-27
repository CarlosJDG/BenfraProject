import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { ACADEMIC_TRACKS, isAcademicTrackId } from "@/lib/academic-tracks";
import { getStudentSession } from "@/lib/student-session";
import { getStudentPortal, getStudentSubmittedReports } from "@/lib/student-portal";
import {
  buildAcademicRecord,
  getConversationalSessions,
  getHistoricalLevelScores,
} from "@/lib/student-academic";
import { StudentPortalHero } from "@/components/estudiante/StudentPortalHero";
import {
  AcademicRecordTable,
  ConversationalSessionsTable,
} from "@/components/estudiante/AcademicRecordTable";

export default async function RecordAcademicoPage({
  params,
}: {
  params: Promise<{ track: string }>;
}) {
  const { track } = await params;
  if (!isAcademicTrackId(track)) notFound();

  const session = await getStudentSession();
  if (!session) redirect("/estudiante/login");

  const supabase = createAdminClient();
  const portal = await getStudentPortal(supabase, session.ci);
  if (!portal) redirect("/estudiante/login");

  if (track === "avanzado" && !portal.enrolled_avanzado) {
    redirect("/estudiante/record/intermedio-avanzado");
  }

  const firstName = portal.full_name.split(/\s+/)[0] ?? portal.full_name;
  const trackMeta = ACADEMIC_TRACKS[track];

  if (track === "conversacional") {
    let sessions: Awaited<ReturnType<typeof getConversationalSessions>> = [];
    try {
      sessions = await getConversationalSessions(supabase, session.ci);
    } catch {
      sessions = [];
    }

    return (
      <div className="space-y-6">
        <StudentPortalHero firstName={firstName} />
        <ConversationalSessionsTable sessions={sessions} />
      </div>
    );
  }

  const reports = await getStudentSubmittedReports(supabase, session.ci);
  const historical = await getHistoricalLevelScores(supabase, session.ci, track);
  const record = buildAcademicRecord(track, reports, historical);

  return (
    <div className="space-y-6">
      <StudentPortalHero firstName={firstName} />

      {portal.enrolled_avanzado ? (
        <div className="flex flex-wrap gap-2">
          <Link
            href="/estudiante/record/intermedio-avanzado"
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${
              track === "intermedio-avanzado"
                ? "bg-[var(--primary)] text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Intermedio–Avanzado
          </Link>
          <Link
            href="/estudiante/record/avanzado"
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${
              track === "avanzado"
                ? "bg-[var(--primary)] text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Avanzado C1
          </Link>
        </div>
      ) : null}

      <p className="text-sm text-slate-600">{trackMeta.description}</p>
      <AcademicRecordTable record={record} />
    </div>
  );
}
