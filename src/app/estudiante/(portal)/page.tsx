import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentSession } from "@/lib/student-session";
import { getStudentPortal, getStudentSubmittedReports } from "@/lib/student-portal";
import { getLatestReportEntry } from "@/lib/student-academic";
import { EstudiantePanelShell } from "@/components/panel/EstudiantePanelShell";

export default async function EstudianteHomePage() {
  const session = await getStudentSession();
  if (!session) redirect("/estudiante/login");

  let portal = null;
  let reports: Awaited<ReturnType<typeof getStudentSubmittedReports>> = [];
  let latest: Awaited<ReturnType<typeof getLatestReportEntry>> = null;

  try {
    const supabase = createAdminClient();
    portal = await getStudentPortal(supabase, session.ci);
    reports = await getStudentSubmittedReports(supabase, session.ci);
    latest = await getLatestReportEntry(supabase, session.ci, reports);
  } catch {
    redirect("/estudiante/login");
  }

  if (!portal) redirect("/estudiante/login");

  const firstName = portal.full_name.split(/\s+/)[0] ?? portal.full_name;
  const aprobados = reports.filter((r) => r.resultStatus === "aprobado").length;

  return (
    <EstudiantePanelShell
      firstName={firstName}
      documentId={session.ci}
      blocked={portal.portal_access_enabled === false}
      reportsCount={reports.length}
      aprobados={aprobados}
      latest={latest}
    />
  );
}
