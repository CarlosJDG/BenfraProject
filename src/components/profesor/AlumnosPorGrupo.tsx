import { programGroupLabel } from "@/lib/program-groups";

type Student = {
  id: string;
  row_number: number;
  ci: string | null;
  full_name: string;
};

type CourseBlock = {
  courseId: string;
  program_group: string;
  level_number: number;
  schedule_time: string;
  book_name: string;
  students: Student[];
};

export function AlumnosPorGrupo({ groups }: { groups: CourseBlock[] }) {
  if (!groups.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center">
        <p className="text-4xl">👥</p>
        <p className="mt-3 font-semibold text-slate-700">Sin alumnos registrados</p>
        <p className="mt-1 text-sm text-slate-500">
          El director agrega estudiantes en <strong>Grupos y alumnos → Gestionar</strong>.
        </p>
      </div>
    );
  }

  const total = groups.reduce((n, g) => n + g.students.length, 0);

  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-600">
        <span className="font-bold text-[var(--primary)]">{total}</span> estudiantes en{" "}
        <span className="font-bold text-[var(--primary)]">{groups.length}</span> grupo
        {groups.length !== 1 ? "s" : ""}. Aparecen solos al crear un informe.
      </p>

      {groups.map((group) => (
        <section
          key={group.courseId}
          id={`grupo-${group.courseId}`}
          className="data-table-wrap scroll-mt-6"
        >
          <div className="border-b border-slate-100 bg-gradient-to-r from-[var(--primary)]/5 to-transparent px-5 py-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge bg-[var(--primary)]/10 text-[var(--primary)]">
                {programGroupLabel(group.program_group)}
              </span>
              <span className="text-sm font-bold text-[var(--primary-dark)]">
                Nivel {String(group.level_number).padStart(2, "0")}
              </span>
              <span className="text-xs text-slate-500">· {group.schedule_time}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">{group.book_name}</p>
          </div>

          {group.students.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">Este grupo aún no tiene alumnos.</p>
          ) : (
            <table className="min-w-full text-sm">
              <thead>
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                    Nº
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                    C.I.
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                    Nombre
                  </th>
                </tr>
              </thead>
              <tbody>
                {group.students.map((s) => (
                  <tr key={s.id} className="border-t border-slate-100 hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                        {s.row_number}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{s.ci ?? "—"}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{s.full_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ))}
    </div>
  );
}
