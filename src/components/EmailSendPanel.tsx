"use client";

import { useState } from "react";
import { Alert, Button, Card } from "@/components/ui";

export function EmailSendPanel({
  reportId,
  teacherName,
  teacherEmail,
  feedback,
  feedbackSent,
  reportSubmitted,
}: {
  reportId: string;
  teacherName: string;
  teacherEmail: string | null;
  feedback?: string;
  feedbackSent?: boolean;
  reportSubmitted?: boolean;
}) {
  const [busy, setBusy] = useState<"feedback" | "pdf" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function send(kind: "teacher_feedback" | "teacher_informe_pdf") {
    setBusy(kind === "teacher_feedback" ? "feedback" : "pdf");
    setError(null);
    setMessage(null);

    const res = await fetch(`/api/reports/${reportId}/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind }),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      setError(data.error ?? "No se pudo enviar el correo.");
      setBusy(null);
      return;
    }

    setMessage(
      kind === "teacher_feedback"
        ? "Retroalimentación enviada por correo."
        : "Informe PDF enviado por correo al profesor."
    );
    setBusy(null);
  }

  return (
    <Card className="border-[var(--primary)]/20 bg-[var(--primary)]/5">
      <h3 className="text-sm font-bold text-[var(--primary-dark)]">Enviar por correo electrónico</h3>
      <p className="mt-1 text-sm text-slate-600">
        Se usa el <strong>correo de acceso</strong> del profesor registrado en su cuenta.
      </p>

      {!teacherEmail ? (
        <Alert variant="info">
          Este profesor no tiene correo en su cuenta. Regístralo al crearlo en{" "}
          <strong>Profesores</strong>.
        </Alert>
      ) : (
        <p className="mt-2 text-xs text-slate-500">
          Correo de {teacherName}: {teacherEmail}
        </p>
      )}

      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      {message ? <p className="mt-2 text-sm text-emerald-700">{message}</p> : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="primary"
          disabled={!feedbackSent || !feedback?.trim() || !teacherEmail || busy !== null}
          onClick={() => void send("teacher_feedback")}
        >
          {busy === "feedback" ? "Enviando…" : "1. Retroalimentación por correo"}
        </Button>
        <Button
          type="button"
          variant="accent"
          disabled={!reportSubmitted || !teacherEmail || busy !== null}
          onClick={() => void send("teacher_informe_pdf")}
        >
          {busy === "pdf" ? "Enviando…" : "2. Informe PDF por correo"}
        </Button>
      </div>
    </Card>
  );
}
