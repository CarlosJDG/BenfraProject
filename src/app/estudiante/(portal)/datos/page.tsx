import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentSession } from "@/lib/student-session";
import { getStudentPortal } from "@/lib/student-portal";
import { ModalInfoBox } from "@/components/ModalActionButton";
import { PanelSection } from "@/components/ProfilePanel";
import { StudentDatosForm } from "@/components/estudiante/StudentDatosForm";

export default async function EstudianteDatosPage() {
  const session = await getStudentSession();
  if (!session) redirect("/estudiante/login");

  const supabase = createAdminClient();
  const portal = await getStudentPortal(supabase, session.ci);
  if (!portal) redirect("/estudiante/login");

  if (portal.portal_access_enabled === false) {
    return (
      <div className="space-y-5">
        <header>
          <h1 className="text-xl font-bold text-[var(--primary-dark)]">Mis datos</h1>
        </header>
        <ModalInfoBox tone="warning">Tu acceso al portal está suspendido.</ModalInfoBox>
      </div>
    );
  }

  const firstName = portal.full_name.split(/\s+/)[0] ?? portal.full_name;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-[var(--primary-dark)]">Mis datos</h1>
        <p className="mt-1 text-sm text-slate-600">
          Hola, {firstName} · Doc. {session.ci}
        </p>
      </header>

      <PanelSection id="datos" title="Datos y PIN" accent="primary">
        <StudentDatosForm
          initialPhone={portal.phone_whatsapp ?? ""}
          initialEmail={portal.email ?? ""}
        />
      </PanelSection>
    </div>
  );
}
