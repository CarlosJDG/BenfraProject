"use client";

import { StudentPdfDownloadButton } from "@/components/estudiante/StudentPdfDownloadButton";
import { certificationDisplayLevel } from "@/lib/advanced-levels";
import { formatReportStudentName } from "@/lib/person-name";
import { programGroupLabel } from "@/lib/program-groups";
import type { StudentReportItem } from "@/lib/student-portal";

/** Vista previa alineada a LEVEL REPORT.pdf oficial — sin scroll horizontal (capturas WhatsApp). */
export function LevelReportPreview({
  report,
  studentName,
  classPerformanceScore,
  finalOralGrade,
  finalWrittenGrade,
  showDownload = true,
}: {
  report: StudentReportItem;
  studentName: string;
  documentId?: string;
  classPerformanceScore?: number | null;
  finalOralGrade?: number | null;
  finalWrittenGrade?: number | null;
  showDownload?: boolean;
}) {
  const program = programGroupLabel(report.programGroup).toUpperCase();
  const displayName = formatReportStudentName(studentName);
  const displayLevel = certificationDisplayLevel(report.levelNumber);
  const levelPct =
    report.levelScorePercent != null ? `${report.levelScorePercent}%` : "%";

  return (
    <div className="level-report-preview overflow-visible rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-sm)]">
      <div className="relative border-b border-slate-200 px-5 py-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="inline-block border-2 border-slate-700 px-4 py-1.5">
              <h2 className="text-lg font-bold tracking-wide text-slate-800">LEVEL REPORT</h2>
            </div>
            <p className="mt-4 text-sm">
              <span className="font-bold text-slate-800">STUDENT&apos;S NAME:</span>{" "}
              <span className="uppercase text-slate-900">{displayName}</span>
            </p>
            <p className="mt-2 text-sm">
              <span className="font-bold text-slate-800">LEVEL:</span>
            </p>
            <p className="mt-1 text-center text-sm font-semibold tracking-wide text-slate-700">
              {program}
            </p>
            <p className="mt-1 text-center text-sm font-semibold text-slate-800">
              Nivel {String(displayLevel).padStart(2, "0")}
            </p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpeg" alt="" className="h-20 w-20 shrink-0 rounded-full object-cover" />
        </div>
      </div>

      <div className="px-5 py-4">
        <div className="overflow-visible border border-slate-400">
          <div className="grid grid-cols-3 border-b border-slate-400 bg-slate-900 text-center text-xs font-bold uppercase tracking-wide text-white sm:text-sm">
            <div className="col-span-2 border-r border-slate-600 px-2 py-2.5">Oral Evaluation</div>
            <div className="px-2 py-2.5">Written Evaluation</div>
          </div>

          <div className="grid grid-cols-3">
            <div className="border-r border-slate-300 bg-slate-200 px-2 py-3 text-center">
              <p className="text-[10px] font-semibold leading-snug text-slate-800 sm:text-xs">
                CLASS PERFORMANCE
                <br />
                (10 points)
              </p>
              <p className="mt-3 text-xl font-semibold text-slate-900">
                {classPerformanceScore ?? ""}
              </p>
            </div>
            <div className="border-r border-slate-300 bg-slate-200 px-2 py-3 text-center">
              <p className="text-[10px] font-semibold leading-snug text-slate-800 sm:text-xs">
                FINAL ORAL GRADE
                <br />
                (90 points)
              </p>
              <p className="mt-3 text-xl font-semibold text-slate-900">{finalOralGrade ?? ""}</p>
            </div>
            <div className="bg-slate-200 px-2 py-3 text-center">
              <p className="text-[10px] font-semibold leading-snug text-slate-800 sm:text-xs">
                FINAL WRITTEN GRADE
                <br />
                (100 points)
              </p>
              <p className="mt-3 text-xl font-semibold text-slate-900">
                {finalWrittenGrade ?? ""}
              </p>
            </div>
          </div>

          <div className="border-t border-slate-400 bg-slate-200 px-4 py-3 text-center text-sm font-bold text-slate-900">
            LEVEL SCORE: <span className="text-[var(--accent)]">{levelPct}</span>
          </div>
        </div>

        <p className="mt-4 text-center text-xs leading-relaxed text-slate-600">
          El índice porcentual expresado por el desempeño del participante está calculado en base a
          100% siendo esta la ponderación más alta y 70% el mínimo aprobatorio para este nivel.
        </p>
        <p className="tagline mt-3 text-center text-sm text-[var(--accent)]">
          Saber inglés te permitirá destacar del resto…
        </p>
      </div>

      {showDownload ? (
        <div className="flex justify-end border-t border-slate-100 px-5 py-4">
          <StudentPdfDownloadButton reportId={report.reportId} label="Descargar PDF" />
        </div>
      ) : null}
    </div>
  );
}
