import { redirect } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentSession } from "@/lib/student-session";
import { getStudentPortal, getStudentSubmittedReports } from "@/lib/student-portal";
import { StudentPortalHero } from "@/components/estudiante/StudentPortalHero";
import { Card } from "@/components/ui";

export default async function EstudianteHomePage() {
  const session = await getStudentSession();
  if (!session) redirect("/estudiante/login");

  let portal = null;
  let reports: Awaited<ReturnType<typeof getStudentSubmittedReports>> = [];

  try {
    const supabase = createAdminClient();
    portal = await getStudentPortal(supabase, session.ci);
    reports = await getStudentSubmittedReports(supabase, session.ci);
  } catch {
    redirect("/estudiante/login");
  }

  if (!portal) redirect("/estudiante/login");

  const firstName = portal.full_name.split(/\s+/)[0] ?? portal.full_name;
  const aprobados = reports.filter((r) => r.resultStatus === "aprobado").length;

  return (
    <div className="space-y-6">
      <StudentPortalHero firstName={firstName} />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Informes disponibles
          </p>
          <p className="mt-1 text-3xl font-bold text-[var(--primary)]">{reports.length}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Niveles aprobados
          </p>
          <p className="mt-1 text-3xl font-bold text-emerald-700">{aprobados}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Documento</p>
          <p className="mt-1 text-lg font-bold text-slate-700">{session.ci}</p>
        </Card>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/estudiante/reporte-actual"
          className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-[var(--shadow-sm)] transition hover:border-[var(--primary)]/30 hover:shadow-md"
        >
          <p className="font-bold text-[var(--primary-dark)]">Reporte actual</p>
          <p className="mt-1 text-sm text-slate-600">Ver y descargar tu informe de nivel vigente</p>
        </Link>
        <Link
          href="/estudiante/record/intermedio-avanzado"
          className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-[var(--shadow-sm)] transition hover:border-[var(--primary)]/30 hover:shadow-md"
        >
          <p className="font-bold text-[var(--primary-dark)]">Record académico</p>
          <p className="mt-1 text-sm text-slate-600">
            Historial por programa: Intermedio-Avanzado, Avanzado y Conversacional
          </p>
        </Link>
        <Link
          href="/estudiante/constancia"
          className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-[var(--shadow-sm)] transition hover:border-[var(--primary)]/30 hover:shadow-md"
        >
          <p className="font-bold text-[var(--primary-dark)]">Constancia de estudio</p>
          <p className="mt-1 text-sm text-slate-600">Certificado de inscripción en PDF</p>
        </Link>
        <Link
          href="/estudiante/datos"
          className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-[var(--shadow-sm)] transition hover:border-[var(--primary)]/30 hover:shadow-md"
        >
          <p className="font-bold text-[var(--primary-dark)]">Mis datos</p>
          <p className="mt-1 text-sm text-slate-600">Actualizar teléfono y correo de contacto</p>
        </Link>
      </div>
    </div>
  );
}
