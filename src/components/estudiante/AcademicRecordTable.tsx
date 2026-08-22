import Link from "next/link";
import type { AcademicRecord } from "@/lib/student-academic";
import { StudentRecordPdfButton } from "@/components/estudiante/StudentRecordPdfButton";

/** Vista de certificación oficial: NIVEL | PUNTUACIÓN | CEFR + PROMEDIO */
export function AcademicRecordTable({ record }: { record: AcademicRecord }) {
  const hasScores = record.rows.some((r) => r.score != null);
  const mid = record.trackId === "intermedio-avanzado" ? 9 : record.rows.length;
  const first = record.rows.slice(0, mid);
  const second = record.rows.slice(mid);

  function TableBlock({ rows }: { rows: AcademicRecord["rows"] }) {
    if (!rows.length) return null;
    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[320px] text-sm">
          <thead>
            <tr className="bg-[var(--primary)] text-white">
              <th className="px-4 py-2.5 text-center font-bold">NIVEL</th>
              <th className="px-4 py-2.5 text-center font-bold">PUNTUACIÓN</th>
              <th className="px-4 py-2.5 text-center font-bold">CEFR</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={`${row.displayLevel}-${row.cefr}`}
                className="border-t border-slate-100 odd:bg-white even:bg-slate-50/80"
              >
                <td className="px-4 py-2 text-center font-medium text-slate-800">
                  {row.displayLevel}
                </td>
                <td className="px-4 py-2 text-center text-slate-700">
                  {row.score != null ? `${row.score}%` : "%"}
                </td>
                <td className="px-4 py-2 text-center font-semibold text-slate-800">{row.cefr}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-sm)]">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
          <h2 className="text-lg font-bold uppercase tracking-wide text-[var(--primary-dark)]">
            Certificación de aprobación de niveles
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {record.courseTitle} · {record.mcerLabel}
          </p>
        </div>

        <TableBlock rows={first} />
        {second.length ? (
          <div className="border-t border-slate-200">
            <TableBlock rows={second} />
          </div>
        ) : null}

        <div className="border-t-2 border-slate-300 bg-slate-100 px-4 py-3">
          <div className="flex flex-wrap items-center justify-center gap-6 text-sm font-bold text-[var(--primary-dark)]">
            <span>PROMEDIO</span>
            <span>{record.average != null ? `${record.average}%` : "—"}</span>
          </div>
        </div>
      </div>

      {!hasScores ? (
        <p className="text-sm text-slate-600">
          {record.trackId === "avanzado"
            ? "La certificación Avanzado (C1, 4 niveles) usa la plantilla oficial. Las puntuaciones aparecerán cuando existan informes de ese curso."
            : "Las puntuaciones se completan con los informes de nivel enviados por el profesor."}
        </p>
      ) : null}

      <div className="flex justify-end">
        <StudentRecordPdfButton trackId={record.trackId} label="Descargar certificación PDF" />
      </div>
    </div>
  );
}

export function ConversationalSessionsTable({
  sessions,
}: {
  sessions: {
    id: string;
    sessionDate: string;
    topic: string;
    dynamic: string | null;
    classNumber: number | null;
  }[];
}) {
  if (!sessions.length) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-sm text-slate-600">
        No hay clases conversacionales registradas todavía. El docente cargará las sesiones y tu
        desempeño aparecerá aquí.
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-sm)]">
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
        <h2 className="text-lg font-bold uppercase tracking-wide text-[var(--primary-dark)]">
          Conversational English
        </h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead>
            <tr className="bg-[var(--primary)] text-white">
              <th className="px-3 py-2.5 text-left">DATE</th>
              <th className="px-3 py-2.5 text-left">TOPICS</th>
              <th className="px-3 py-2.5 text-left">DYNAMIC</th>
              <th className="px-3 py-2.5 text-left">PERFORMANCE</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => (
              <tr key={s.id} className="border-t border-slate-100">
                <td className="px-3 py-2 whitespace-nowrap text-slate-700">
                  {new Date(s.sessionDate).toLocaleDateString("es-VE")}
                </td>
                <td className="px-3 py-2 text-slate-800">
                  {s.classNumber ? `CLASS ${s.classNumber}: ` : ""}
                  {s.topic}
                </td>
                <td className="px-3 py-2 text-slate-600">{s.dynamic ?? "—"}</td>
                <td className="px-3 py-2">
                  <Link
                    href={`/estudiante/record/conversacional/${s.id}`}
                    className="font-semibold text-[var(--primary)] underline hover:text-[var(--primary-light)]"
                  >
                    PERFORMANCE
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
