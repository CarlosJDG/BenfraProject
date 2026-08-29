"use client";

import { useState } from "react";
import type { ReportStudentSummary } from "@/lib/report-student-summary";
import { resultColor } from "@/lib/types";
import { Alert, Button, Card } from "@/components/ui";

export function StudentEmailSummaryPanel({
  reportId,
  reportSubmitted,
  summary,
}: {
  reportId: string;
  reportSubmitted: boolean;
  summary: ReportStudentSummary;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const withEmail = summary.rows.filter((r) => r.email);
  const missingEmail = summary.rows.length - withEmail.length;

  async function sendOne(studentId: string) {
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/reports/${reportId}/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "student_result", studentId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "No se pudo enviar el correo.");
      return;
    }
    setMessage("Correo enviado al alumno.");
  }

  async function sendAll() {
    if (!withEmail.length) {
      setError("Ningún alumno tiene correo registrado en el portal.");
      return;
    }
    if (
      !confirm(
        `Se enviará un correo a ${withEmail.length} alumno${withEmail.length !== 1 ? "s" : ""}. ¿Continuar?`
      )
    ) {
      return;
    }

    setBusy(true);
    setError(null);
    setMessage(null);

    const res = await fetch(`/api/reports/${reportId}/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "student_result" }),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      setError(data.error ?? "No se pudo enviar a todos.");
    } else {
      setMessage(`Correos enviados a ${withEmail.length} alumno${withEmail.length !== 1 ? "s" : ""}.`);
    }
    setBusy(false);
  }

  return (
    <Card>
      <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--primary-dark)]">
        Resultados a estudiantes (correo)
      </h3>
      <p className="mt-1 text-sm text-slate-600">
        Usa el correo registrado en el portal del estudiante (<strong>Mis datos</strong>).
      </p>

      {!reportSubmitted ? (
        <Alert variant="info">
          El informe debe estar enviado por el profesor para notificar resultados.
        </Alert>
      ) : null}

      {missingEmail > 0 ? (
        <p className="mt-3 text-xs text-amber-800">
          {missingEmail} alumno{missingEmail !== 1 ? "s" : ""} sin correo registrado.
        </p>
      ) : null}

      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      {message ? <p className="mt-2 text-sm text-emerald-700">{message}</p> : null}

      {summary.rows.length > 0 && reportSubmitted ? (
        <>
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left">
                <tr>
                  <th className="px-3 py-2 font-semibold text-slate-600">Nº</th>
                  <th className="px-3 py-2 font-semibold text-slate-600">Alumno</th>
                  <th className="px-3 py-2 font-semibold text-slate-600">Resultado</th>
                  <th className="px-3 py-2 font-semibold text-slate-600">Correo</th>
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
                    <td className="px-3 py-2 text-xs text-slate-500">{row.email ?? "—"}</td>
                    <td className="px-3 py-2 text-right">
                      <Button
                        type="button"
                        variant="secondary"
                        className="text-xs"
                        disabled={!row.email || !reportSubmitted || busy}
                        onClick={() => void sendOne(row.studentId)}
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
            variant="primary"
            disabled={!withEmail.length || busy || !reportSubmitted}
            onClick={() => void sendAll()}
          >
            {busy ? "Enviando…" : `Enviar a todos (${withEmail.length})`}
          </Button>
        </>
      ) : null}
    </Card>
  );
}
