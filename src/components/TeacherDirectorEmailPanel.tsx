"use client";

import { useState } from "react";
import { Alert, Button, Card } from "@/components/ui";

export function TeacherDirectorEmailPanel({
  reportId,
  reportSubmitted,
}: {
  reportId: string;
  reportSubmitted: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function sendToDirector() {
    setBusy(true);
    setError(null);
    setMessage(null);

    const res = await fetch(`/api/reports/${reportId}/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "director_report_submitted" }),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      setError(data.error ?? "No se pudo enviar el correo al director.");
      setBusy(false);
      return;
    }

    setMessage("Informe enviado por correo al director.");
    setBusy(false);
  }

  return (
    <Card className="border-[var(--primary)]/20 bg-[var(--primary)]/5">
      <h3 className="text-sm font-bold text-[var(--primary-dark)]">
        Enviar informe al director por correo
      </h3>
      <p className="mt-1 text-sm text-slate-600">
        Se envía al correo de acceso del director con el PDF del informe adjunto.
      </p>

      {!reportSubmitted ? (
        <Alert variant="info">Primero debes enviar el informe desde el botón «Enviar informe».</Alert>
      ) : null}

      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      {message ? <p className="mt-2 text-sm text-emerald-700">{message}</p> : null}

      <Button
        type="button"
        variant="primary"
        className="mt-4"
        disabled={!reportSubmitted || busy}
        onClick={() => void sendToDirector()}
      >
        {busy ? "Enviando…" : "Enviar al director por correo"}
      </Button>
    </Card>
  );
}
