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
  const { t, locale } = useLanguage();
  const dateLocale = locale === "es" ? "es-VE" : "en-US";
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
      setError(data.error ?? t("sweep.feedbackSaveError"));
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
            {t("sweep.feedbackToTeacher")}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[var(--primary-dark)]">{teacherName}</h1>
          <p className="mt-1 text-sm text-slate-600">
            {groupLabel} ·{" "}
            {t("common.levelN", { n: String(levelNumber).padStart(2, "0") })} · {scheduleTime}
          </p>
        </div>
      ) : null}

      {status !== "submitted" ? (
        <Alert variant="info">{t("sweep.reportStillDraft")}</Alert>
      ) : null}

      {sentAt ? (
        <Alert variant="success">
          {t("sweep.feedbackSentOn", {
            date: new Date(sentAt).toLocaleString(dateLocale),
          })}
        </Alert>
      ) : status === "submitted" ? (
        <Alert variant="info">{t("sweep.feedbackWriteHint")}</Alert>
      ) : null}

      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <Card>
        <label className="block text-sm font-bold text-[var(--primary-dark)]">
          {t("sweep.directorNotes")}
        </label>
        <p className="mt-1 text-sm text-slate-500">{t("sweep.directorNotesHint")}</p>
        <textarea
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          disabled={status !== "submitted" || busy}
          rows={8}
          className="mt-3 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm leading-relaxed disabled:bg-slate-100"
          placeholder={t("sweep.feedbackPlaceholder")}
        />

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={status !== "submitted" || busy || !feedback.trim()}
            onClick={() => submit(true)}
          >
            {busy
              ? t("sweep.sending")
              : sentAt
                ? t("sweep.updateResendTeacher")
                : t("sweep.sendToTeacher")}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={status !== "submitted" || busy || !feedback.trim()}
            onClick={() => submit(false)}
          >
            {t("sweep.saveDraft")}
          </Button>
        </div>
      </Card>
    </div>
  );
}
