import { redirect } from "next/navigation";
import { StudentDatosForm } from "@/components/estudiante/StudentDatosForm";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentSession } from "@/lib/student-session";
import { getStudentPortal } from "@/lib/student-portal";

export default async function EstudianteDatosPage() {
  const session = await getStudentSession();
  if (!session) redirect("/estudiante/login");

  let portal = null;
  try {
    const supabase = createAdminClient();
    portal = await getStudentPortal(supabase, session.ci);
  } catch {
    redirect("/estudiante/login");
  }

  if (!portal) redirect("/estudiante/login");

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-[var(--primary-dark)]">Mis datos</h1>
        <p className="mt-1 text-sm text-slate-600">
          {portal.full_name} · Doc. {session.ci}
        </p>
      </div>
      <StudentDatosForm
        initialPhone={portal.phone_whatsapp ?? ""}
        initialEmail={portal.email ?? ""}
      />
    </div>
  );
}
