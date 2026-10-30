"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import type { ReportStudentSummary } from "@/lib/report-student-summary";
import {
  buildStudentResultWhatsAppMessage,
  buildWhatsAppUrl,
  getAppBaseUrl,
  normalizeWhatsAppPhone,
} from "@/lib/whatsapp";
import { resultColor } from "@/lib/types";
import { NotifyChannelButton } from "@/components/NotifyChannelButton";
import { Alert, Card } from "@/components/ui";

export function StudentSendPanel({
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
  const { t } = useLanguage();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const withPhone = summary.rows.filter((r) => normalizeWhatsAppPhone(r.phoneWhatsapp));
  const withEmail = summary.rows.filter((r) => r.email);

  function sendWhatsApp(row: (typeof summary.rows)[0]) {
    if (!row.phoneWhatsapp) return;
    const portalUrl = `${getAppBaseUrl()}/estudiante/login`;
    window.open(
      buildWhatsAppUrl(
        row.phoneWhatsapp,
        buildStudentResultWhatsAppMessage({
          studentName: row.fullName,
          groupLabel,
          levelNumber,
          scheduleTime,
          bookName,
          portalUrl,
        })
      ),
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function sendEmail(studentId: string) {
    setBusy(`em-${studentId}`);
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/reports/${reportId}/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "student_result", studentId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setError(data.error ?? "No se pudo enviar el correo.");
    else setMessage("Correo enviado.");
    setBusy(null);
  }

  async function sendAllWhatsApp() {
    if (!withPhone.length) {
      setError(t("sweep.noStudentWa"));
      return;
    }
    if (!confirm(t("sweep.confirmWaChats", { n: withPhone.length }))) return;
    setBusy("wa-all");
    for (let i = 0; i < withPhone.length; i++) {
      sendWhatsApp(withPhone[i]);
      await new Promise((r) => setTimeout(r, 600));
    }
    setBusy(null);
  }

  async function sendAllEmail() {
    if (!withEmail.length) {
      setError(t("sweep.noStudentEmail"));
      return;
    }
    if (!confirm(t("sweep.confirmEmails", { n: withEmail.length }))) return;
    setBusy("em-all");
    setError(null);
    const res = await fetch(`/api/reports/${reportId}/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "student_result" }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setError(data.error ?? t("sweep.sendError"));
    else setMessage(t("sweep.emailsSentCount", { n: withEmail.length }));
    setBusy(null);
  }

  return (
    <Card className="!p-4">
      <h3 className="text-sm font-bold text-[var(--primary-dark)]">{t("sweep.studentResults")}</h3>
      <p className="mt-0.5 text-xs text-slate-500">
        WhatsApp en Grupos y alumnos · Correo en Mis datos del portal estudiante.
      </p>

      {!reportSubmitted ? (
        <Alert variant="info">El informe debe estar enviado por el profesor.</Alert>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <span className={`rounded-full px-2 py-0.5 ${resultColor("aprobado")}`}>
          Aprobados: {summary.counts.aprobado}
        </span>
        <span className={`rounded-full px-2 py-0.5 ${resultColor("en_riesgo")}`}>
          En riesgo: {summary.counts.en_riesgo}
        </span>
        <span className={`rounded-full px-2 py-0.5 ${resultColor("reprobado")}`}>
          Reprobados: {summary.counts.reprobado}
        </span>
      </div>

      {error ? <p className="mt-2 text-xs text-red-600">{error}</p> : null}
      {message ? <p className="mt-2 text-xs text-emerald-700">{message}</p> : null}

      {summary.rows.length > 0 && reportSubmitted ? (
        <>
          <div className="mt-3 table-scroll rounded-lg border border-slate-200">
            <table className="text-sm">
              <thead className="bg-slate-50 text-left text-xs">
                <tr>
                  <th className="px-2 py-1.5">Nº</th>
                  <th className="px-2 py-1.5">Alumno</th>
                  <th className="px-2 py-1.5">Resultado</th>
                  <th className="px-2 py-1.5 text-right">Enviar</th>
                </tr>
              </thead>
              <tbody>
                {summary.rows.map((row) => (
                  <tr key={row.studentId} className="border-t border-slate-100 text-xs">
                    <td className="px-2 py-2">{row.rowNumber}</td>
                    <td className="px-2 py-2 font-medium">{row.fullName}</td>
                    <td className="px-2 py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold ${resultColor(row.resultStatus)}`}
                      >
                        {row.resultLabelText}
                      </span>
                    </td>
                    <td className="px-2 py-2">
                      <div className="flex justify-end gap-1">
                        <NotifyChannelButton
                          channel="whatsapp"
                          disabled={!row.phoneWhatsapp || busy !== null}
                          loading={busy === `wa-${row.studentId}`}
                          onClick={() => {
                            setBusy(`wa-${row.studentId}`);
                            sendWhatsApp(row);
                            setBusy(null);
                          }}
                        />
                        <NotifyChannelButton
                          channel="email"
                          disabled={!row.email || busy !== null}
                          loading={busy === `em-${row.studentId}`}
                          onClick={() => void sendEmail(row.studentId)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <NotifyChannelButton
              channel="whatsapp"
              label={`Todos WA (${withPhone.length})`}
              disabled={!withPhone.length || busy !== null}
              loading={busy === "wa-all"}
              onClick={() => void sendAllWhatsApp()}
            />
            <NotifyChannelButton
              channel="email"
              label={`Todos correo (${withEmail.length})`}
              disabled={!withEmail.length || busy !== null}
              loading={busy === "em-all"}
              onClick={() => void sendAllEmail()}
            />
          </div>
        </>
      ) : null}
    </Card>
  );
}
