import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentSession } from "@/lib/student-session";
import { getStudentPortal, getStudentSubmittedReports } from "@/lib/student-portal";
import { StudentInformesList } from "@/components/estudiante/StudentInformesList";
import { ModalInfoBox } from "@/components/ModalActionButton";
import { PanelSection } from "@/components/ProfilePanel";
import { getT } from "@/lib/i18n/get-t";

export default async function EstudianteInformesPage() {
  const t = await getT();
  const session = await getStudentSession();
  if (!session) redirect("/estudiante/login");

  const supabase = createAdminClient();
  const portal = await getStudentPortal(supabase, session.ci);
  if (!portal) redirect("/estudiante/login");

  if (portal.portal_access_enabled === false) {
    return (
      <div className="space-y-5">
        <header>
          <h1 className="text-xl font-bold text-[var(--primary-dark)]">{t("student.reportHistory")}</h1>
        </header>
        <ModalInfoBox tone="warning">{t("student.accessSuspended")}</ModalInfoBox>
      </div>
    );
  }

  const reports = await getStudentSubmittedReports(supabase, session.ci);
  const firstName = portal.full_name.split(/\s+/)[0] ?? portal.full_name;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-[var(--primary-dark)]">{t("student.reportHistory")}</h1>
        <p className="mt-1 text-sm text-slate-600">{t("director.hello", { name: firstName })}</p>
      </header>

      <PanelSection id="informes" title={t("student.publishedReports")} accent="navy">
        <StudentInformesList reports={reports} />
      </PanelSection>
    </div>
  );
}
