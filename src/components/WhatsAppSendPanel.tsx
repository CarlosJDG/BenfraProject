"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { PDF_LINKS } from "@/lib/pdf-links";
import { friendlyDbError } from "@/lib/db-errors";
import { programGroupLabel } from "@/lib/program-groups";
import {
  buildFeedbackWhatsAppMessage,
  buildInformePdfWhatsAppMessage,
  buildWhatsAppUrl,
  normalizeWhatsAppPhone,
} from "@/lib/whatsapp";
import { Alert, Button, Card } from "@/components/ui";

export function WhatsAppSendPanel({
  reportId,
  teacherName,
  teacherPhone,
  programGroup,
  levelNumber,
  scheduleTime,
  feedback,
  feedbackSent,
  reportSubmitted,
  onPhoneMissing,
}: {
  reportId: string;
  teacherName: string;
  teacherPhone: string | null;
  programGroup: string;
  levelNumber: number;
  scheduleTime: string;
  feedback?: string;
  feedbackSent?: boolean;
  reportSubmitted?: boolean;
  onPhoneMissing?: () => void;
}) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState<"feedback" | "pdf" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const phone = normalizeWhatsAppPhone(teacherPhone);
  const groupLabel = programGroupLabel(programGroup);

  function openWhatsApp(message: string) {
    if (!phone) {
      setError(t("sweep.registerTeacherWa"));
      onPhoneMissing?.();
      return;
    }
    window.open(buildWhatsAppUrl(teacherPhone!, message), "_blank", "noopener,noreferrer");
  }

  async function sendFeedbackWhatsApp() {
    if (!feedback?.trim() || !feedbackSent) {
      setError(t("sweep.waFeedbackFirst"));
      return;
    }
    setBusy("feedback");
    setError(null);
    try {
      const message = buildFeedbackWhatsAppMessage({
        teacherName,
        groupLabel,
        levelNumber,
        scheduleTime,
        feedback,
      });
      openWhatsApp(message);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("sweep.openWaError"));
    } finally {
      setBusy(null);
    }
  }

  async function sendInformePdfWhatsApp() {
    if (!reportSubmitted) {
      setError(t("sweep.reportMustBeSubmittedShort"));
      return;
    }
    if (!phone) {
      setError(t("sweep.registerTeacherWa"));
      onPhoneMissing?.();
      return;
    }

    setBusy("pdf");
    setError(null);

    try {
      const res = await fetch(`/api/reports/${reportId}/share`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(friendlyDbError(data.error ?? t("sweep.shareLinkError")));
      }

      const pdfRes = await fetch(PDF_LINKS.report(reportId));
      if (pdfRes.ok) {
        const blob = await pdfRes.blob();
        const file = new File(
          [blob],
          `Informe-Nivel-${String(levelNumber).padStart(2, "0")}.pdf`,
          { type: "application/pdf" }
        );

        if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: t("sweep.levelReportShareTitle"),
            text: buildInformePdfWhatsAppMessage({
              teacherName,
              groupLabel,
              levelNumber,
              scheduleTime,
              downloadUrl: data.downloadUrl,
            }),
          });
          setBusy(null);
          return;
        }
      }

      const message = buildInformePdfWhatsAppMessage({
        teacherName,
        groupLabel,
        levelNumber,
        scheduleTime,
        downloadUrl: data.downloadUrl,
      });
      openWhatsApp(message);
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") {
        /* user cancelled share */
      } else {
        setError(e instanceof Error ? e.message : t("sweep.waSendError"));
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card className="border-emerald-200 bg-emerald-50/50">
      <h3 className="text-sm font-bold text-[var(--primary-dark)]">{t("sweep.sendByWhatsApp")}</h3>
      <p className="mt-1 text-sm text-slate-600">{t("sweep.waTwoMessages")}</p>

      {!phone ? (
        <Alert variant="info">{t("sweep.waMissingTeacher")}</Alert>
      ) : (
        <p className="mt-2 text-xs text-slate-500">{t("sweep.waNumberLine", { phone })}</p>
      )}

      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={!feedbackSent || !feedback?.trim() || busy !== null}
          onClick={() => void sendFeedbackWhatsApp()}
          className="border-emerald-300 bg-white hover:bg-emerald-50"
        >
          {busy === "feedback" ? t("sweep.opening") : t("sweep.waFeedbackBtn")}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={!reportSubmitted || busy !== null}
          onClick={() => void sendInformePdfWhatsApp()}
          className="border-emerald-300 bg-white hover:bg-emerald-50"
        >
          {busy === "pdf" ? t("common.preparingPdf") : t("sweep.waPdfBtn")}
        </Button>
      </div>
    </Card>
  );
}
