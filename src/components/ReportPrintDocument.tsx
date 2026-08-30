import Image from "next/image";
import {
  ATTENDANCE_FIELDS,
  resultLabel,
  type Report,
  type ReportEntry,
  type Student,
} from "@/lib/types";
import { programGroupLabel, TAGLINE } from "@/lib/program-groups";
import { sumOralTest } from "@/lib/scoring";

function formatDate(value: string | null): string {
  if (!value) return "—";
  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
}

function printResultClass(status: ReportEntry["result_status"]): string {
  switch (status) {
    case "aprobado":
      return "print-result print-result--ok";
    case "en_riesgo":
      return "print-result print-result--warn";
    case "reprobado":
      return "print-result print-result--fail";
    default:
      return "print-result";
  }
}

export function ReportPrintDocument({
  report,
  teacherName,
  bookName,
  passingThreshold,
  students,
  entries,
  blankTemplate = false,
}: {
  report: Report;
  teacherName: string;
  bookName: string;
  passingThreshold: number;
  students: Student[];
  entries: Record<string, ReportEntry>;
  blankTemplate?: boolean;
}) {
  const groupLabel = programGroupLabel(report.program_group);
  const emptyCell = blankTemplate ? "" : "—";
  const orderedStudents = [...students].sort(
    (a, b) => a.row_number - b.row_number || a.full_name.localeCompare(b.full_name)
  );

  return (
    <article className="report-print-doc">
      {blankTemplate ? (
        <p className="report-print-blank-banner">
          Plantilla en blanco — imprime, completa a mano y súbela escaneada si prefieres no
          diligenciar en el PC.
        </p>
      ) : null}
      <header className="report-print-header">
        <Image
          src="/logo.jpeg"
          alt="Centro Educativo Benjamin Franklin"
          width={88}
          height={88}
          className="report-print-logo"
          priority
        />
        <p className="report-print-tagline">{TAGLINE}</p>
        <h1 className="report-print-title">STUDENT&apos;S LEVEL REPORT</h1>
        <p className="report-print-subtitle">{bookName}</p>
      </header>

      <section className="report-print-meta">
        <div>
          <span className="report-print-meta-label">GRUPO</span>
          <strong>{groupLabel}</strong>
        </div>
        <div>
          <span className="report-print-meta-label">LEVEL</span>
          <strong>{String(report.level_number).padStart(2, "0")}</strong>
        </div>
        <div>
          <span className="report-print-meta-label">TIME</span>
          <strong>{report.schedule_time}</strong>
        </div>
        <div>
          <span className="report-print-meta-label">TEACHER</span>
          <strong>{teacherName}</strong>
        </div>
        <div>
          <span className="report-print-meta-label">ORAL TEST DATE</span>
          <strong>{formatDate(report.oral_test_date)}</strong>
        </div>
        <div>
          <span className="report-print-meta-label">WRITTEN TEST DATE</span>
          <strong>{formatDate(report.written_test_date)}</strong>
        </div>
      </section>

      <p className="report-print-threshold">
        Mínimo aprobatorio: <strong>{passingThreshold}%</strong>
      </p>

      <div className="report-print-table-wrap">
        <table className="report-print-table">
          <thead>
            <tr className="report-print-head-main">
              <th rowSpan={2}>Nº</th>
              <th rowSpan={2}>C.I.</th>
              <th rowSpan={2}>STUDENT&apos;S NAME</th>
              <th colSpan={12}>ATTENDANCE CONTROL</th>
              <th colSpan={3}>ORAL TEST</th>
              <th rowSpan={2}>CLASS (10)</th>
              <th rowSpan={2}>ORAL (90)</th>
              <th rowSpan={2}>WRITTEN (100)</th>
              <th rowSpan={2}>LEVEL %</th>
              <th rowSpan={2}>ESTADO</th>
            </tr>
            <tr className="report-print-head-sub">
              {Array.from({ length: 12 }, (_, i) => (
                <th key={i}>{String(i + 1).padStart(2, "0")}</th>
              ))}
              <th>1</th>
              <th>2</th>
              <th>3</th>
            </tr>
          </thead>
          <tbody>
            {orderedStudents.map((student, index) => {
              const entry = entries[student.id];
              const oralTotal = entry
                ? sumOralTest(entry.class_perf_1, entry.class_perf_2, entry.class_perf_3)
                : null;

              return (
                <tr key={student.id}>
                  <td className="text-center">{index + 1}</td>
                  <td>{student.ci ?? "—"}</td>
                  <td className="name-cell">{student.full_name}</td>
                  {ATTENDANCE_FIELDS.map((field) => (
                    <td key={field} className="att-cell">
                      {!blankTemplate && entry?.[field] ? "✓" : ""}
                    </td>
                  ))}
                  <td className="score-cell">{blankTemplate ? "" : (entry?.class_perf_1 ?? emptyCell)}</td>
                  <td className="score-cell">{blankTemplate ? "" : (entry?.class_perf_2 ?? emptyCell)}</td>
                  <td className="score-cell">{blankTemplate ? "" : (entry?.class_perf_3 ?? emptyCell)}</td>
                  <td className="score-cell">
                    {blankTemplate ? "" : (entry?.class_performance_score ?? emptyCell)}
                  </td>
                  <td className="score-cell font-semibold">
                    {blankTemplate ? "" : (oralTotal ?? emptyCell)}
                  </td>
                  <td className="score-cell">{blankTemplate ? "" : (entry?.final_written_grade ?? emptyCell)}</td>
                  <td className="score-cell font-semibold">
                    {!blankTemplate && entry?.level_score_percent != null
                      ? `${entry.level_score_percent}%`
                      : emptyCell}
                  </td>
                  <td>
                    {blankTemplate ? (
                      <span className="print-result"> </span>
                    ) : (
                      <span className={printResultClass(entry?.result_status ?? null)}>
                        {resultLabel(entry?.result_status ?? null)}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {report.general_observations?.trim() ? (
        <section className="report-print-observations">
          <h2>OBSERVATIONS</h2>
          <p>{report.general_observations}</p>
        </section>
      ) : null}

      <footer className="report-print-footer">
        <p>Centro Educativo Benjamin Franklin — Level Report</p>
        <p>
          Generado el{" "}
          {new Date().toLocaleDateString("es-VE", {
            day: "2-digit",
            month: "long",
            year: "numeric",
          })}
        </p>
      </footer>
    </article>
  );
}
