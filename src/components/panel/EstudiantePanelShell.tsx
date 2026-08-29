"use client";

import Link from "next/link";
import { ModalInfoBox } from "@/components/ModalActionButton";
import { PanelSection } from "@/components/ProfilePanel";
import { QuickStat, QuickStatRow } from "@/components/ActionCenter";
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
  reportsCount,
  aprobados,
  latest,
}: {
  firstName: string;
  documentId: string;
  blocked: boolean;
  reportsCount: number;
  aprobados: number;
  latest: LatestReport;
}) {
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-[var(--primary-dark)]">Consolidado</h1>
        <p className="mt-1 text-sm text-slate-600">Hola, {firstName}</p>
      </header>

      {blocked ? (
        <ModalInfoBox tone="warning">
          Tu acceso al portal está suspendido. Contacta a dirección académica.
        </ModalInfoBox>
      ) : null}

      <QuickStatRow>
        <QuickStat label="Informes" value={reportsCount} tone="primary" />
        <QuickStat label="Aprobados" value={aprobados} tone="success" />
        <QuickStat label="Documento" value={documentId} tone="gold" />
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
    </div>
  );
}
