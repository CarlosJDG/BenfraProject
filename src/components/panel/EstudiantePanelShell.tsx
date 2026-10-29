"use client";

import Link from "next/link";
import { ModalInfoBox } from "@/components/ModalActionButton";
import { QuickStat, QuickStatRow } from "@/components/ActionCenter";
import { StudentPortalHero } from "@/components/estudiante/StudentPortalHero";
import { PanelSection } from "@/components/ProfilePanel";
import { StudentRankingPanel } from "@/components/ranking/StudentRankingPanel";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import type { RankingPeriodView } from "@/lib/student-ranking";
import type { StudentReportItem } from "@/lib/student-portal";

type LatestReport = {
  report: StudentReportItem;
  classPerformanceScore?: number | null;
  finalOralGrade?: number | null;
  finalWrittenGrade?: number | null;
} | null;

export function EstudiantePanelShell({
  firstName,
  documentId,
  blocked,
  latest,
  ranking,
}: {
  firstName: string;
  documentId: string;
  blocked: boolean;
  latest: LatestReport;
  ranking: RankingPeriodView;
}) {
  const { t } = useLanguage();
  const displayDocument = documentId.toUpperCase();

  return (
    <div className="space-y-5">
      <StudentPortalHero firstName={firstName} />

      {blocked ? (
        <ModalInfoBox tone="warning">
          Your portal access is suspended. Contact academic direction.
        </ModalInfoBox>
      ) : null}

      <QuickStatRow>
        <QuickStat label={t("student.document")} value={displayDocument} tone="gold" />
        <QuickStat
          label={t("student.portal")}
          value={blocked ? t("student.portalBlocked") : t("student.portalActive")}
          tone={blocked ? "accent" : "success"}
        />
      </QuickStatRow>

      <PanelSection id="resumen" title={t("student.academicSummary")} accent="primary">
        {blocked ? (
          <p className="text-sm text-slate-600">Access suspended.</p>
        ) : latest ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-[var(--primary-dark)]">
                {latest.report.groupLabel} · {t("moh.level")}{" "}
                {String(latest.report.levelNumber).padStart(2, "0")}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {latest.report.bookName} · {latest.report.scheduleTime}
              </p>
              {latest.report.resultLabelText ? (
                <p className="mt-2 text-sm font-medium text-slate-700">
                  Result: {latest.report.resultLabelText}
                  {latest.report.levelScorePercent != null
                    ? ` · ${latest.report.levelScorePercent}%`
                    : ""}
                </p>
              ) : null}
            </div>
            <Link href="/estudiante/reporte-actual" className="benfra-btn benfra-btn--accent !text-sm">
              {t("student.viewReport")}
            </Link>
          </div>
        ) : (
          <p className="text-sm text-slate-600">
            You do not have a published report yet. We will notify you on WhatsApp when it is ready.
            Meanwhile, use the side menu for certificate, academic record, or your data.
          </p>
        )}
      </PanelSection>

      {!blocked ? <StudentRankingPanel ranking={ranking} showHistory={false} /> : null}
    </div>
  );
}
