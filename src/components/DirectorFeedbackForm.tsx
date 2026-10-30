"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { programGroupLabel } from "@/lib/program-groups";
import { Alert, BackLink, Button, Card } from "@/components/ui";

export function DirectorFeedbackForm({
  reportId,
  teacherName,
  programGroup,
  levelNumber,
  scheduleTime,
  status,
  initialFeedback,
  initialSentAt,
  backHref,
  embedded = false,
}: {
  reportId: string;
  teacherName: string;
  programGroup: string;
  levelNumber: number;
  scheduleTime: string;
  status: string;
  initialFeedback: string;
  initialSentAt: string | null;
  backHref: string;
  embedded?: boolean;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const [feedback, setFeedback] = useState(initialFeedback);
  const [sentAt, setSentAt] = useState(initialSentAt);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function submit(send: boolean) {
    setBusy(true);
    setError(null);
    setSuccess(null);

    const res = await fetch(`/api/reports/${reportId}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feedback, send }),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      setError(data.error ?? "No se pudo guardar la retroalimentación.");
      setBusy(false);
      return;
    }

    if (send && data.sent_at) {
      setSentAt(data.sent_at);
    }
    setSuccess(data.message ?? (send ? t("feedback.sentToTeacher") : t("feedback.draftSaved")));
    setBusy(false);
    router.refresh();
  }

  const groupLabel = programGroupLabel(programGroup);

  return (
    <div className={embedded ? "space-y-4" : "mx-auto max-w-2xl space-y-6"}>
      {!embedded ? <BackLink href={backHref} label={t("common.back")} /> : null}

      {!embedded ? (
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--primary)]">
            Retroalimentación al profesor
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[var(--primary-dark)]">{teacherName}</h1>
          <p className="mt-1 text-sm text-slate-600">
            {groupLabel} · Nivel {String(levelNumber).padStart(2, "0")} · {scheduleTime}
          </p>
        </div>
      ) : null}

      {status !== "submitted" ? (
        <Alert variant="info">
          Este informe aún está en borrador. El profesor debe enviarlo antes de que puedas
          retroalimentar.
        </Alert>
      ) : null}

      {sentAt ? (
        <Alert variant="success">
          Retroalimentación enviada al profesor el{" "}
          {new Date(sentAt).toLocaleString("es-VE")}. Puedes editarla y volver a enviar.
        </Alert>
      ) : status === "submitted" ? (
        <Alert variant="info">
          Escribe tus observaciones y pulsa «Enviar al profesor». El docente las verá en su
          informe enviado.
        </Alert>
      ) : null}

      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <Card>
        <label className="block text-sm font-bold text-[var(--primary-dark)]">
          Observaciones del director
        </label>
        <p className="mt-1 text-sm text-slate-500">
          Comentarios sobre el informe, desempeño del grupo, correcciones o indicaciones para el
          profesor.
        </p>
        <textarea
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          disabled={status !== "submitted" || busy}
          rows={8}
          className="mt-3 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm leading-relaxed disabled:bg-slate-100"
          placeholder="Ej.: Revisar las calificaciones de asistencia del alumno #3. Excelente trabajo general con el grupo. Reforzar participación oral en la próxima unidad…"
        />

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={status !== "submitted" || busy || !feedback.trim()}
            onClick={() => submit(true)}
          >
            {busy ? "Enviando…" : sentAt ? "Actualizar y reenviar al profesor" : "Enviar al profesor"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={status !== "submitted" || busy || !feedback.trim()}
            onClick={() => submit(false)}
          >
            Guardar borrador
          </Button>
        </div>
      </Card>
    </div>
  );
}
