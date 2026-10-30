"use client";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Card } from "@/components/ui";

export function TeacherFeedbackView({
  feedback,
  sentAt,
}: {
  feedback: string;
  sentAt: string;
}) {
  const { t, locale } = useLanguage();
  const dateLocale = locale === "es" ? "es-VE" : "en-US";

  return (
    <Card className="mb-4 border-[var(--gold)]/40 bg-[var(--gold-soft)]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--primary-dark)]">
          {t("sweep.directorFeedbackTitle")}
        </h3>
        <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
          {t("sweep.receivedOn", {
            date: new Date(sentAt).toLocaleDateString(dateLocale),
          })}
        </span>
      </div>
      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">{feedback}</p>
    </Card>
  );
}
