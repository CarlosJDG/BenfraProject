"use client";

import { useState } from "react";
import type { ReportStudentSummary } from "@/lib/report-student-summary";
import { programGroupLabel } from "@/lib/program-groups";
import {
  buildStudentResultWhatsAppMessage,
  buildWhatsAppUrl,
  getAppBaseUrl,
  normalizeWhatsAppPhone,
} from "@/lib/whatsapp";
import { resultColor } from "@/lib/types";
import { Alert, Button, Card } from "@/components/ui";

export function StudentWhatsAppSummaryPanel({
  reportId,
  groupLabel,
  levelNumber,
  scheduleTime,
  bookName,
  reportSubmitted,
  summary,
}: {
  reportId: string;
  groupLabel: string;
  levelNumber: number;
  scheduleTime: string;
  bookName?: string;
  reportSubmitted: boolean;
  summary: ReportStudentSummary;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const withPhone = summary.rows.filter((r) => normalizeWhatsAppPhone(r.phoneWhatsapp));
  const missingPhone = summary.rows.length - withPhone.length;

  function sendToStudent(row: (typeof summary.rows)[0]) {
    if (!row.phoneWhatsapp) return;
    const portalUrl = `${getAppBaseUrl()}/estudiante/login`;
    const message = buildStudentResultWhatsAppMessage({
      studentName: row.fullName,
      groupLabel,
      levelNumber,
      scheduleTime,
      bookName,
      levelScorePercent: row.levelScorePercent,
      resultStatus: row.resultStatus,
      portalUrl,
    });
    window.open(buildWhatsAppUrl(row.phoneWhatsapp, message), "_blank", "noopener,noreferrer");
  }

  async function sendToAll() {
    if (!withPhone.length) {
      setError("Ningún alumno tiene WhatsApp registrado. Agrégalo en Grupos y alumnos.");
      return;
    }
    if (
      !confirm(
        `Se abrirán ${withPhone.length} chats de WhatsApp (uno por alumno). ¿Continuar?`
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    for (let i = 0; i < withPhone.length; i++) {
      sendToStudent(withPhone[i]);
      await new Promise((r) => setTimeout(r, 800));
    }
    setBusy(false);
  }

  return (
    <Card>
      <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--primary-dark)]">
        Resultados a estudiantes (WhatsApp)
      </h3>
      <p className="mt-1 text-sm text-slate-600">
        Envía a cada alumno su resultado (aprobado, en riesgo o reprobado). Registra el WhatsApp en{" "}
        <strong>Grupos y alumnos</strong>.
      </p>

      {!reportSubmitted ? (
        <Alert variant="info">
          El informe debe estar enviado por el profesor para notificar resultados.
        </Alert>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2 text-xs">
        <span className={`rounded-full px-2.5 py-1 ${resultColor("aprobado")}`}>
          Aprobados: {summary.counts.aprobado}
        </span>
        <span className={`rounded-full px-2.5 py-1 ${resultColor("en_riesgo")}`}>
          En riesgo: {summary.counts.en_riesgo}
        </span>
        <span className={`rounded-full px-2.5 py-1 ${resultColor("reprobado")}`}>
          Reprobados: {summary.counts.reprobado}
        </span>
        {summary.counts.sin_calificar > 0 ? (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
            Sin calificar: {summary.counts.sin_calificar}
          </span>
        ) : null}
      </div>

      {missingPhone > 0 ? (
        <p className="mt-3 text-xs text-amber-800">
          {missingPhone} alumno{missingPhone !== 1 ? "s" : ""} sin WhatsApp registrado.
        </p>
      ) : null}

      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}

      {summary.rows.length > 0 && reportSubmitted ? (
        <>
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left">
                <tr>
                  <th className="px-3 py-2 font-semibold text-slate-600">Nº</th>
                  <th className="px-3 py-2 font-semibold text-slate-600">Alumno</th>
                  <th className="px-3 py-2 font-semibold text-slate-600">Resultado</th>
                  <th className="px-3 py-2 font-semibold text-slate-600">WhatsApp</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {summary.rows.map((row) => (
                  <tr key={row.studentId} className="border-t border-slate-100">
                    <td className="px-3 py-2">{row.rowNumber}</td>
                    <td className="px-3 py-2 font-medium">{row.fullName}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${resultColor(row.resultStatus)}`}
                      >
                        {row.resultLabelText}
                        {row.levelScorePercent != null ? ` · ${row.levelScorePercent}%` : ""}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-xs text-slate-500">
                      {row.phoneWhatsapp ? `+${normalizeWhatsAppPhone(row.phoneWhatsapp)}` : "—"}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Button
                        type="button"
                        variant="secondary"
                        className="text-xs"
                        disabled={!row.phoneWhatsapp || !reportSubmitted}
                        onClick={() => sendToStudent(row)}
                      >
                        Enviar
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button
            type="button"
            className="mt-4"
            disabled={!withPhone.length || busy || !reportSubmitted}
            onClick={() => void sendToAll()}
          >
            {busy ? "Abriendo chats…" : `Enviar a todos (${withPhone.length})`}
          </Button>
        </>
      ) : null}
    </Card>
  );
}
