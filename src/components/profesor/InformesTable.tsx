import Link from "next/link";
import { programGroupLabel } from "@/lib/program-groups";

type Report = {
  id: string;
  course_id: string;
  status: string;
  level_number: number;
  schedule_time: string;
  program_group: string;
  submitted_at: string | null;
  created_at: string;
  director_feedback_sent_at?: string | null;
};

export function InformesTable({ reports }: { reports: Report[] }) {
  if (!reports.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center">
        <p className="text-4xl">📋</p>
        <p className="mt-3 font-semibold text-slate-700">Aún no hay informes</p>
        <p className="mt-1 text-sm text-slate-500">
          Ve a <strong>Mis grupos</strong> y pulsa <strong>+ Informe de nivel</strong>.
        </p>
        <Link
          href="/profesor/grupos"
          className="mt-4 inline-flex rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-[var(--primary-light)]"
        >
          Ir a Mis grupos
        </Link>
      </div>
    );
  }

  return (
    <div className="data-table-wrap overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="text-left">
          <tr>
            <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">Nivel</th>
            <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">Grupo</th>
            <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">Horario</th>
            <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">Estado</th>
            <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">Fecha</th>
            <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">Acción</th>
          </tr>
        </thead>
        <tbody>
          {reports.map((r) => (
            <tr key={r.id} className="border-t border-slate-100 transition hover:bg-[var(--primary)]/[0.03]">
              <td className="px-4 py-3.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary)]/10 text-xs font-bold text-[var(--primary)]">
                  {String(r.level_number).padStart(2, "0")}
                </span>
              </td>
              <td className="px-4 py-3.5 font-medium text-slate-700">{programGroupLabel(r.program_group)}</td>
              <td className="px-4 py-3.5 text-slate-600">{r.schedule_time}</td>
              <td className="px-4 py-3.5">
                <span
                  className={`badge ${
                    r.status === "submitted"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {r.status === "submitted" ? "✓ Enviado" : "◷ Borrador"}
                </span>
                {r.director_feedback_sent_at ? (
                  <span className="ml-2 badge bg-[var(--gold-soft)] text-amber-900">
                    Retroalimentación
                  </span>
                ) : null}
              </td>
              <td className="px-4 py-3.5 text-slate-500">
                {(r.submitted_at ? new Date(r.submitted_at) : new Date(r.created_at)).toLocaleDateString("es-VE")}
              </td>
              <td className="px-4 py-3.5">
                <Link
                  href={`/profesor/informe/${r.id}`}
                  className="inline-flex rounded-lg bg-[var(--primary)]/10 px-3 py-1.5 text-xs font-bold text-[var(--primary)] transition hover:bg-[var(--primary)]/15"
                >
                  Abrir informe
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
