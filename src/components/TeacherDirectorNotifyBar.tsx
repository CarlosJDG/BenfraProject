"use client";

import { useState } from "react";
import {
  buildDirectorReportSubmittedMessage,
  buildWhatsAppUrl,
  normalizeWhatsAppPhone,
} from "@/lib/whatsapp";
import { NotifyChannelPair } from "@/components/NotifyChannelButton";

export function TeacherDirectorNotifyBar({
  reportId,
  reportSubmitted,
  directorPhone,
  directorName,
  teacherName,
  groupLabel,
  levelNumber,
  scheduleTime,
}: {
  reportId: string;
  reportSubmitted: boolean;
  directorPhone: string | null;
  directorName: string;
  teacherName: string;
  groupLabel: string;
  levelNumber: number;
  scheduleTime: string;
}) {
  const [busy, setBusy] = useState<"wa" | "em" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const phone = normalizeWhatsAppPhone(directorPhone);

  function sendWhatsApp() {
    if (!phone || !directorPhone) {
      setError("El director no tiene WhatsApp registrado.");
      return;
    }
    setBusy("wa");
    setError(null);
    setMessage(null);
    window.open(
      buildWhatsAppUrl(
        directorPhone,
        buildDirectorReportSubmittedMessage({
          directorName,
          teacherName,
          groupLabel,
          levelNumber,
          scheduleTime,
        })
      ),
      "_blank",
      "noopener,noreferrer"
    );
    setBusy(null);
  }

  async function sendEmail() {
    setBusy("em");
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/reports/${reportId}/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "director_report_submitted" }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setError(data.error ?? "No se pudo enviar el correo.");
    else setMessage("Correo enviado al director.");
    setBusy(null);
  }

  if (!reportSubmitted) return null;

  return (
    <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-700">Avisar al director</span>
        <NotifyChannelPair
          whatsapp={{
            disabled: !phone || busy !== null,
            loading: busy === "wa",
            onClick: sendWhatsApp,
          }}
          email={{
            disabled: busy !== null,
            loading: busy === "em",
            onClick: () => void sendEmail(),
          }}
        />
      </div>
      {error ? <p className="mt-1.5 text-xs text-red-600">{error}</p> : null}
      {message ? <p className="mt-1.5 text-xs text-emerald-700">{message}</p> : null}
    </div>
  );
}
