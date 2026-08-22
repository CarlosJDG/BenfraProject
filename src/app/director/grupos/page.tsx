import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { programGroupLabel } from "@/lib/program-groups";
import { countStudentsByCourse } from "@/lib/queries";
import { Button, Card, PageHeader } from "@/components/ui";

export default async function GruposPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "director") redirect("/profesor");

  const { data: courses } = await supabase
    .from("courses")
    .select("*, levels(book_name)")
    .order("created_at", { ascending: false });

  const { data: teachers } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("role", "teacher");

  const teacherMap = Object.fromEntries((teachers ?? []).map((t) => [t.id, t.full_name]));

  const courseIds = (courses ?? []).map((c) => c.id);
  const studentCounts = await countStudentsByCourse(supabase, courseIds);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Grupos, horarios y estudiantes"
        description="Asigna profesor, programa (grupo), nivel y horario; luego registra la lista de alumnos."
        action={
          <Link href="/director/grupos/nuevo">
            <Button>+ Nuevo grupo</Button>
          </Link>
        }
      />

      {!courses?.length ? (
        <Card>
          <p className="text-sm text-slate-500">
            No hay grupos creados. Crea uno y agrega los estudiantes; el profesor los verá
            automáticamente al hacer un informe.
          </p>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-white shadow-[var(--shadow-sm)]">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left">
              <tr>
                <th className="px-4 py-3 font-semibold text-slate-600">Grupo</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Nivel</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Horario</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Profesor</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Alumnos</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Estado</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {courses.map((c) => (
                <tr key={c.id} className="border-t border-slate-100 transition hover:bg-slate-50/80">
                  <td className="px-4 py-3">{programGroupLabel(c.program_group)}</td>
                  <td className="px-4 py-3">{String(c.level_number).padStart(2, "0")}</td>
                  <td className="px-4 py-3">{c.schedule_time}</td>
                  <td className="px-4 py-3">{teacherMap[c.teacher_id] ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className="badge bg-[var(--primary)]/10 text-[var(--primary)]">
                      {studentCounts[c.id] ?? 0}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        c.is_active
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {c.is_active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/director/grupos/${c.id}`}
                      className="font-semibold text-[var(--primary)] hover:underline"
                    >
                      Gestionar alumnos
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
