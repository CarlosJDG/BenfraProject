import Link from "next/link";
import { redirect } from "next/navigation";
import { programGroupLabel } from "@/lib/program-groups";
import { createClient } from "@/lib/supabase/server";
import { resultColor } from "@/lib/types";
import { Card } from "@/components/ui";
import { DirectorWhatsAppEditor } from "@/components/DirectorWhatsAppEditor";

export default async function DirectorPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "director") redirect("/profesor");

  const { data: reports } = await supabase
    .from("reports")
    .select("id, course_id, status, level_number, schedule_time, program_group, submitted_at, created_at, teacher_id")
    .order("created_at", { ascending: false });

  const { data: teachers } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("role", "teacher");

  const teacherMap = Object.fromEntries((teachers ?? []).map((t) => [t.id, t.full_name]));

  const { data: entries } = await supabase
    .from("report_entries")
    .select("result_status, level_score_percent");

  const total = entries?.length ?? 0;
  const aprobados = entries?.filter((e) => e.result_status === "aprobado").length ?? 0;
  const enRiesgo = entries?.filter((e) => e.result_status === "en_riesgo").length ?? 0;
  const reprobados = entries?.filter((e) => e.result_status === "reprobado").length ?? 0;
  const enviados = reports?.filter((r) => r.status === "submitted").length ?? 0;
  const pendientes = reports?.filter((r) => r.status === "draft").length ?? 0;

  return (
    <div className="space-y-6">
      <DirectorWhatsAppEditor initialPhone={profile.phone_whatsapp ?? null} />

      <h2 className="text-lg font-bold text-[var(--primary-dark)]">Consolidado general</h2>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Informes enviados</p>
          <p className="mt-1 text-3xl font-bold text-emerald-700">{enviados}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Borradores pendientes</p>
          <p className="mt-1 text-3xl font-bold text-amber-600">{pendientes}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Alumnos aprobados</p>
          <p className="mt-1 text-3xl font-bold text-emerald-700">{aprobados}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">En riesgo / Reprobados</p>
          <p className="mt-1 text-3xl font-bold text-[var(--accent)]">{enRiesgo + reprobados}</p>
        </Card>
      </div>

      <section>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Todos los informes
        </h3>
        <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-white shadow-[var(--shadow-sm)]">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left">
              <tr>
                <th className="px-4 py-3 font-semibold text-slate-600">Profesor</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Grupo</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Nivel</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Horario</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Estado</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Enviado</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {!reports?.length ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    No hay informes registrados.
                  </td>
                </tr>
              ) : (
                reports.map((r) => (
                  <tr key={r.id} className="border-t border-slate-100 transition hover:bg-slate-50/80">
                    <td className="px-4 py-3">{teacherMap[r.teacher_id] ?? "—"}</td>
                    <td className="px-4 py-3">{programGroupLabel(r.program_group)}</td>
                    <td className="px-4 py-3">{String(r.level_number).padStart(2, "0")}</td>
                    <td className="px-4 py-3">{r.schedule_time}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          r.status === "submitted"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {r.status === "submitted" ? "Enviado" : "Borrador"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {r.submitted_at
                        ? new Date(r.submitted_at).toLocaleDateString("es-VE")
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/director/informe/${r.id}`}
                        className="inline-flex rounded-lg bg-[var(--primary)]/10 px-3 py-1.5 text-xs font-bold text-[var(--primary)] transition hover:bg-[var(--primary)]/15"
                      >
                        Gestionar informe
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {total > 0 && (
        <Card>
          <h3 className="mb-3 font-semibold text-[var(--primary-dark)]">Distribución de resultados</h3>
          <div className="flex flex-wrap gap-3 text-sm">
            <span className={`rounded-full px-3 py-1.5 ${resultColor("aprobado")}`}>
              Aprobados: {aprobados} ({Math.round((aprobados / total) * 100)}%)
            </span>
            <span className={`rounded-full px-3 py-1.5 ${resultColor("en_riesgo")}`}>
              En riesgo: {enRiesgo}
            </span>
            <span className={`rounded-full px-3 py-1.5 ${resultColor("reprobado")}`}>
              Reprobados: {reprobados}
            </span>
          </div>
        </Card>
      )}
    </div>
  );
}
