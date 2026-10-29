"use client";

import { resultColor } from "@/lib/types";
import { Card } from "@/components/ui";
import { StudentPdfDownloadButton } from "@/components/estudiante/StudentPdfDownloadButton";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import type { StudentReportItem } from "@/lib/student-portal";

export function StudentInformesList({ reports }: { reports: StudentReportItem[] }) {
  const { t, locale } = useLanguage();

  if (!reports.length) {
    return (
      <Card className="text-center">
        <p className="mt-3 font-semibold text-slate-700">{t("student.noPublishedReports")}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {reports.map((report) => (
        <Card
          key={`${report.reportId}-${report.studentId}`}
          className="flex flex-wrap items-center justify-between gap-4"
        >
          <div>
            <p className="font-bold text-[var(--primary-dark)]">
              {report.groupLabel} · {t("table.level")}{" "}
              {String(report.levelNumber).padStart(2, "0")}
            </p>
            <p className="mt-0.5 text-sm text-slate-600">
              {report.scheduleTime} · {report.bookName}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {report.submittedAt
                ? new Date(report.submittedAt).toLocaleDateString(
                    locale === "es" ? "es-VE" : "en-US",
                    {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    }
                  )
                : "—"}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {report.levelScorePercent != null ? (
                <span className="text-sm font-semibold text-[var(--accent)]">
                  {report.levelScorePercent}%
                </span>
              ) : null}
              {report.resultStatus ? (
                <span className={`badge ${resultColor(report.resultStatus)}`}>
                  {report.resultLabelText}
                </span>
              ) : null}
            </div>
          </div>
          <StudentPdfDownloadButton
            reportId={report.reportId}
            label={t("student.downloadReportPdf")}
          />
        </Card>
      ))}
    </div>
  );
}
