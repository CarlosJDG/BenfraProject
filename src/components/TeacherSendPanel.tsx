"use client";

import { useState } from "react";
import { PDF_LINKS } from "@/lib/pdf-links";
import { friendlyDbError } from "@/lib/db-errors";
import { programGroupLabel } from "@/lib/program-groups";
import {
  buildFeedbackWhatsAppMessage,
  buildInformePdfWhatsAppMessage,
  buildWhatsAppUrl,
  normalizeWhatsAppPhone,
} from "@/lib/whatsapp";
import { NotifyChannelPair } from "@/components/NotifyChannelButton";
import { Alert, Card } from "@/components/ui";

export function TeacherSendPanel({
  reportId,
  teacherName,
  teacherPhone,
  teacherEmail,
  programGroup,
  levelNumber,
  scheduleTime,
  feedback,
  feedbackSent,
  reportSubmitted,
}: {
  reportId: string;
  teacherName: string;
  teacherPhone: string | null;
  teacherEmail: string | null;
  programGroup: string;
  levelNumber: number;
  scheduleTime: string;
  feedback?: string;
  feedbackSent?: boolean;
  reportSubmitted?: boolean;
}) {
  const [busy, setBusy] = useState<"wa-fb" | "wa-pdf" | "em-fb" | "em-pdf" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const phone = normalizeWhatsAppPhone(teacherPhone);
  const groupLabel = programGroupLabel(programGroup);

  function openWhatsApp(messageText: string) {
    if (!phone || !teacherPhone) {
      setError("Registra el WhatsApp del profesor.");
      return false;
    }
    window.open(buildWhatsAppUrl(teacherPhone, messageText), "_blank", "noopener,noreferrer");
    return true;
  }

  async function sendFeedbackWhatsApp() {
    if (!feedback?.trim() || !feedbackSent) {
      setError("Primero envía la retroalimentación desde el formulario.");
      return;
    }
    setBusy("wa-fb");
    setError(null);
    setMessage(null);
    openWhatsApp(
      buildFeedbackWhatsAppMessage({
        teacherName,
        groupLabel,
        levelNumber,
        scheduleTime,
        feedback,
      })
    );
    setBusy(null);
  }

  async function sendFeedbackEmail() {
    if (!feedback?.trim() || !feedbackSent) {
      setError("Primero envía la retroalimentación desde el formulario.");
      return;
    }
    if (!teacherEmail) {
      setError("El profesor no tiene correo registrado.");
      return;
    }
    setBusy("em-fb");
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/reports/${reportId}/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "teacher_feedback" }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setError(data.error ?? "No se pudo enviar el correo.");
    else setMessage("Retroalimentación enviada por correo.");
    setBusy(null);
  }

  async function sendPdfWhatsApp() {
    if (!reportSubmitted) {
      setError("El informe debe estar enviado por el profesor.");
      return;
    }
    if (!phone) {
      setError("Registra el WhatsApp del profesor.");
      return;
    }
    setBusy("wa-pdf");
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/reports/${reportId}/share`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(friendlyDbError(data.error ?? "No se pudo generar el enlace."));
      openWhatsApp(
        buildInformePdfWhatsAppMessage({
          teacherName,
          groupLabel,
          levelNumber,
          scheduleTime,
          downloadUrl: data.downloadUrl,
        })
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo abrir WhatsApp.");
    } finally {
      setBusy(null);
    }
  }

  async function sendPdfEmail() {
    if (!reportSubmitted) {
      setError("El informe debe estar enviado por el profesor.");
      return;
    }
    if (!teacherEmail) {
      setError("El profesor no tiene correo registrado.");
      return;
    }
    setBusy("em-pdf");
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/reports/${reportId}/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "teacher_informe_pdf" }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) setError(data.error ?? "No se pudo enviar el correo.");
    else setMessage("Informe PDF enviado por correo.");
    setBusy(null);
  }

  return (
    <Card className="!p-4">
      <h3 className="text-sm font-bold text-[var(--primary-dark)]">Enviar al profesor</h3>
      <p className="mt-0.5 text-xs text-slate-500">
        {phone ? `WhatsApp: +${phone}` : "Sin WhatsApp"}
        {teacherEmail ? ` · Correo: ${teacherEmail}` : " · Sin correo"}
      </p>

      <div className="mt-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2">
          <span className="text-xs font-medium text-slate-700">Retroalimentación</span>
          <NotifyChannelPair
            whatsapp={{
              disabled: !feedbackSent || !feedback?.trim() || busy !== null,
              loading: busy === "wa-fb",
              onClick: () => void sendFeedbackWhatsApp(),
            }}
            email={{
              disabled: !feedbackSent || !feedback?.trim() || !teacherEmail || busy !== null,
              loading: busy === "em-fb",
              onClick: () => void sendFeedbackEmail(),
            }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2">
          <span className="text-xs font-medium text-slate-700">Informe PDF</span>
          <NotifyChannelPair
            whatsapp={{
              disabled: !reportSubmitted || busy !== null,
              loading: busy === "wa-pdf",
              onClick: () => void sendPdfWhatsApp(),
            }}
            email={{
              disabled: !reportSubmitted || !teacherEmail || busy !== null,
              loading: busy === "em-pdf",
              onClick: () => void sendPdfEmail(),
            }}
          />
        </div>
      </div>

      {error ? <p className="mt-2 text-xs text-red-600">{error}</p> : null}
      {message ? <p className="mt-2 text-xs text-emerald-700">{message}</p> : null}
    </Card>
  );
}
