import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentSession } from "@/lib/student-session";
import { getStudentPortal } from "@/lib/student-portal";
import { ModalInfoBox } from "@/components/ModalActionButton";
import { PanelSection } from "@/components/ProfilePanel";
import { StudentDatosForm } from "@/components/estudiante/StudentDatosForm";
import { getT } from "@/lib/i18n/get-t";

export default async function EstudianteDatosPage() {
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
          <h1 className="text-xl font-bold text-[var(--primary-dark)]">{t("student.myData")}</h1>
        </header>
        <ModalInfoBox tone="warning">{t("student.accessSuspended")}</ModalInfoBox>
      </div>
    );
  }

  const firstName = portal.full_name.split(/\s+/)[0] ?? portal.full_name;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-[var(--primary-dark)]">{t("student.myData")}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {t("student.helloDoc", { name: firstName, doc: session.ci })}
        </p>
      </header>

      <PanelSection id="datos" title={t("student.dataAndPin")} accent="primary">
        <StudentDatosForm
          initialPhone={portal.phone_whatsapp ?? ""}
          initialEmail={portal.email ?? ""}
        />
      </PanelSection>
    </div>
  );
}
