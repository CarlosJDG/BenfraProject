"use client";

import Link from "next/link";
import { ModalInfoBox } from "@/components/ModalActionButton";
import { QuickStat, QuickStatRow } from "@/components/ActionCenter";
import { StudentPortalHero } from "@/components/estudiante/StudentPortalHero";
import { PanelSection } from "@/components/ProfilePanel";
import { StudentRankingPanel } from "@/components/ranking/StudentRankingPanel";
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
  const displayDocument = documentId.toUpperCase();

  return (
    <div className="space-y-5">
      <StudentPortalHero firstName={firstName} />

      {blocked ? (
        <ModalInfoBox tone="warning">
          Tu acceso al portal está suspendido. Contacta a dirección académica.
        </ModalInfoBox>
      ) : null}

      <QuickStatRow>
        <QuickStat label="Documento" value={displayDocument} tone="gold" />
        <QuickStat
          label="Portal"
          value={blocked ? "Bloqueado" : "Activo"}
          tone={blocked ? "accent" : "success"}
        />
      </QuickStatRow>

      <PanelSection id="resumen" title="Resumen académico" accent="primary">
        {blocked ? (
          <p className="text-sm text-slate-600">Acceso suspendido.</p>
        ) : latest ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-[var(--primary-dark)]">
                {latest.report.groupLabel} · Nivel{" "}
                {String(latest.report.levelNumber).padStart(2, "0")}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {latest.report.bookName} · {latest.report.scheduleTime}
              </p>
              {latest.report.resultLabelText ? (
                <p className="mt-2 text-sm font-medium text-slate-700">
                  Resultado: {latest.report.resultLabelText}
                  {latest.report.levelScorePercent != null
                    ? ` · ${latest.report.levelScorePercent}%`
                    : ""}
                </p>
              ) : null}
            </div>
            <Link href="/estudiante/reporte-actual" className="benfra-btn benfra-btn--accent !text-sm">
              Ver informe
            </Link>
          </div>
        ) : (
          <p className="text-sm text-slate-600">
            Aún no tienes un informe publicado. Te avisaremos por WhatsApp cuando esté listo. Mientras
            tanto, usa el menú lateral para constancia, récord o tus datos.
          </p>
        )}
      </PanelSection>

      {!blocked ? <StudentRankingPanel ranking={ranking} showHistory={false} /> : null}
    </div>
  );
}
