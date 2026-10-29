"use client";

import { useState } from "react";
import Link from "next/link";
import { programGroupLabel } from "@/lib/program-groups";
import { PDF_LINKS } from "@/lib/pdf-links";
import { resultColor } from "@/lib/types";
import { DeleteDraftReportButton } from "@/components/DeleteDraftReportButton";
import { Modal } from "@/components/Modal";
import { ModalActionButton, ModalActionGrid, ModalInfoBox } from "@/components/ModalActionButton";
import { PanelSection } from "@/components/ProfilePanel";
import { QuickStat, QuickStatRow } from "@/components/ActionCenter";
import { StudentRankingPanel } from "@/components/ranking/StudentRankingPanel";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import type { RankingPeriodView } from "@/lib/student-ranking";
import { Card } from "@/components/ui";

type Report = {
  id: string;
  status: string;
  level_number: number;
  schedule_time: string;
  program_group: string;
  submitted_at: string | null;
  teacher_id: string;
  scan_original_name?: string | null;
};

type Course = {
  id: string;
  level_number: number;
  schedule_time: string;
  program_group: string;
  is_active: boolean;
  teacher_id: string;
};

export function DirectorPanelShell({
  firstName,
  courses,
  reports,
  teacherMap,
  studentCounts,
  stats,
  ranking,
  rankingHistory,
}: {
  firstName: string;
  courses: Course[];
  reports: Report[];
  teacherMap: Record<string, string>;
  studentCounts: Record<string, number>;
  stats: {
    enviados: number;
    pendientes: number;
    aprobados: number;
    enRiesgo: number;
    reprobados: number;
    total: number;
  };
  ranking: RankingPeriodView;
  rankingHistory: RankingPeriodView[];
}) {
  const [courseModal, setCourseModal] = useState<Course | null>(null);
  const [reportModal, setReportModal] = useState<Report | null>(null);
  const { t } = useLanguage();

  return (
    <>
      <div className="space-y-5">
        <header>
          <h1 className="text-xl font-bold text-[var(--primary-dark)]">{t("director.consolidated")}</h1>
          <p className="mt-1 text-sm text-slate-600">{t("director.hello", { name: firstName })}</p>
        </header>

        <QuickStatRow>
          <QuickStat label={t("director.groups")} value={courses.length} tone="primary" />
          <QuickStat label={t("director.submitted")} value={stats.enviados} tone="success" />
          <QuickStat label={t("director.drafts")} value={stats.pendientes} tone="warning" />
          <QuickStat
            label={t("director.riskFail")}
            value={stats.enRiesgo + stats.reprobados}
            tone="accent"
          />
        </QuickStatRow>

        <StudentRankingPanel
          ranking={ranking}
          history={rankingHistory}
          showHistory
          variant="institution"
        />

        <PanelSection id="grupos" title={t("director.groupsSchedule")} accent="primary">
          {!courses.length ? (
            <ModalInfoBox tone="warning">{t("director.noGroups")}</ModalInfoBox>
          ) : (
            <div className="data-table-wrap data-table-wrap--sticky">
              <table className="text-sm">
                <thead className="text-left">
                  <tr>
                    <th className="px-3 py-2">{t("director.group")}</th>
                    <th className="px-3 py-2">{t("director.level")}</th>
                    <th className="px-3 py-2">{t("director.teacher")}</th>
                    <th className="px-3 py-2">{t("director.students")}</th>
                    <th className="px-3 py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((c) => (
                    <tr key={c.id} className="border-t border-slate-100">
                      <td className="px-3 py-2.5">{programGroupLabel(c.program_group)}</td>
                      <td className="px-3 py-2.5">{String(c.level_number).padStart(2, "0")}</td>
                      <td className="px-3 py-2.5">{teacherMap[c.teacher_id] ?? "—"}</td>
                      <td className="px-3 py-2.5">{studentCounts[c.id] ?? 0}</td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setCourseModal(c)}
                          className="benfra-btn benfra-btn--primary !px-3 !py-1.5 !text-xs"
                        >
                          {t("director.actions")}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </PanelSection>

        <PanelSection id="informes" title={t("director.reportsConsolidated")} accent="navy">
          <div className="data-table-wrap data-table-wrap--sticky">
            <table className="text-sm">
              <thead className="text-left">
                <tr>
                  <th className="px-3 py-2">{t("director.teacher")}</th>
                  <th className="px-3 py-2">{t("director.group")}</th>
                  <th className="px-3 py-2">{t("table.level")}</th>
                  <th className="px-3 py-2">{t("director.status")}</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {!reports.length ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-slate-500">
                      {t("director.noReports")}
                    </td>
                  </tr>
                ) : (
                  reports.map((r) => (
                    <tr key={r.id} className="border-t border-slate-100">
                      <td className="px-3 py-2.5">{teacherMap[r.teacher_id] ?? "—"}</td>
                      <td className="px-3 py-2.5">{programGroupLabel(r.program_group)}</td>
                      <td className="px-3 py-2.5">{String(r.level_number).padStart(2, "0")}</td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`badge ${r.status === "submitted" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}
                        >
                          {r.status === "submitted"
                            ? t("director.submittedStatus")
                            : t("director.draftStatus")}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <Link
                            href={`/director/informe/${r.id}`}
                            className="benfra-btn benfra-btn--accent !px-3 !py-1.5 !text-xs"
                          >
                            {t("director.manage")}
                          </Link>
                          <button
                            type="button"
                            onClick={() => setReportModal(r)}
                            className="benfra-btn benfra-btn--outline !px-2.5 !py-1.5 !text-xs"
                            aria-label={t("director.moreReportOptions")}
                            title={t("director.moreReportOptions")}
                          >
                            ···
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {stats.total > 0 ? (
            <Card className="mt-3 !p-3">
              <div className="flex flex-wrap gap-2 text-sm">
                <span className={`rounded-full px-3 py-1 ${resultColor("aprobado")}`}>
                  {t("director.approved", { n: stats.aprobados })}
                </span>
                <span className={`rounded-full px-3 py-1 ${resultColor("en_riesgo")}`}>
                  {t("director.atRisk", { n: stats.enRiesgo })}
                </span>
                <span className={`rounded-full px-3 py-1 ${resultColor("reprobado")}`}>
                  {t("director.failed", { n: stats.reprobados })}
                </span>
              </div>
            </Card>
          ) : null}
        </PanelSection>
      </div>

      <Modal
        open={!!courseModal}
        onClose={() => setCourseModal(null)}
        title={courseModal ? programGroupLabel(courseModal.program_group) : ""}
        subtitle={
          courseModal
            ? `${t("table.level")} ${String(courseModal.level_number).padStart(2, "0")} · ${courseModal.schedule_time}`
            : undefined
        }
        size="md"
        accent="primary"
      >
        {courseModal ? (
          <ModalActionGrid>
            <ModalActionButton
              icon="groups"
              title={t("director.manageStudents")}
              variant="accent"
              href={`/director/grupos/${courseModal.id}`}
            />
            <ModalActionButton
              icon="reports"
              title={t("director.downloadPdfTemplate")}
              variant="gold"
              href={PDF_LINKS.template(courseModal.id)}
            />
            <ModalActionButton
              icon="teachers"
              title={t("director.assignedTeacher")}
              description={teacherMap[courseModal.teacher_id] ?? "—"}
              variant="neutral"
              disabled
            />
            <ModalInfoBox tone={courseModal.is_active ? "success" : "warning"}>
              {courseModal.is_active
                ? t("director.groupStatusActive", {
                    n: studentCounts[courseModal.id] ?? 0,
                  })
                : t("director.groupStatusArchived", {
                    n: studentCounts[courseModal.id] ?? 0,
                  })}
            </ModalInfoBox>
          </ModalActionGrid>
        ) : null}
      </Modal>

      <Modal
        open={!!reportModal}
        onClose={() => setReportModal(null)}
        title={
          reportModal
            ? t("director.reportLevelTitle", {
                level: String(reportModal.level_number).padStart(2, "0"),
              })
            : ""
        }
        subtitle={
          reportModal
            ? `${programGroupLabel(reportModal.program_group)} · ${teacherMap[reportModal.teacher_id] ?? ""}`
            : undefined
        }
        size="md"
        accent="navy"
      >
        {reportModal ? (
          <ModalActionGrid>
            <ModalActionButton
              icon="chart"
              title={t("director.manageReport")}
              variant="accent"
              href={`/director/informe/${reportModal.id}`}
            />
            {reportModal.status === "submitted" ? (
              <>
                <ModalActionButton
                  icon="reports"
                  title={t("director.downloadPdf")}
                  variant="gold"
                  href={PDF_LINKS.report(reportModal.id)}
                  external
                />
                {reportModal.scan_original_name ? (
                  <ModalActionButton
                    icon="reports"
                    title={t("director.scannedPdf")}
                    description={reportModal.scan_original_name}
                    variant="primary"
                    href={PDF_LINKS.scan(reportModal.id)}
                    external
                  />
                ) : (
                  <ModalActionButton
                    icon="reports"
                    title={t("director.uploadScannedPdf")}
                    description={t("director.noScannedCopy")}
                    variant="neutral"
                    href={`/director/informe/${reportModal.id}?tab=documentos`}
                  />
                )}
              </>
            ) : (
              <>
                <ModalInfoBox tone="warning">{t("director.reportStillDraft")}</ModalInfoBox>
                <DeleteDraftReportButton
                  reportId={reportModal.id}
                  onDeleted={() => setReportModal(null)}
                />
              </>
            )}
          </ModalActionGrid>
        ) : null}
      </Modal>
    </>
  );
}
