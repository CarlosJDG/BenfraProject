import { resultColor } from "@/lib/types";
import { Card } from "@/components/ui";
import { StudentPdfDownloadButton } from "@/components/estudiante/StudentPdfDownloadButton";
import type { StudentReportItem } from "@/lib/student-portal";

export function StudentInformesList({ reports }: { reports: StudentReportItem[] }) {
  if (!reports.length) {
    return (
      <Card className="text-center">
        <p className="text-4xl">📋</p>
        <p className="mt-3 font-semibold text-slate-700">Aún no hay informes publicados</p>
        <p className="mt-1 text-sm text-slate-500">
          Cuando el director apruebe tu informe de nivel, aparecerá aquí para descargarlo.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {reports.map((report) => (
        <Card key={`${report.reportId}-${report.studentId}`} className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-bold text-[var(--primary-dark)]">
              {report.groupLabel} · Nivel {String(report.levelNumber).padStart(2, "0")}
            </p>
            <p className="mt-0.5 text-sm text-slate-600">
              {report.scheduleTime} · {report.bookName}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {report.submittedAt
                ? new Date(report.submittedAt).toLocaleDateString("es-VE", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })
                : "—"}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {report.levelScorePercent != null ? (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {report.levelScorePercent}%
                </span>
              ) : null}
              {report.resultStatus ? (
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${resultColor(report.resultStatus)}`}>
                  {report.resultLabelText}
                </span>
              ) : null}
            </div>
          </div>
          <StudentPdfDownloadButton reportId={report.reportId} />
        </Card>
      ))}

      <p className="text-center text-xs text-slate-500">
        Solo puedes ver informes ya enviados por tu profesor y aprobados por dirección.
      </p>
    </div>
  );
}
