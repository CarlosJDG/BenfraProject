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
      <p className="text-sm text-slate-600">{trackMeta.description}</p>
      <AcademicRecordTable record={record} />
    </div>
  );
}
