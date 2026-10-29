"use client";

import Link from "next/link";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { programGroupLabel } from "@/lib/program-groups";

type Report = {
  id: string;
  course_id: string;
  status: string;
  level_number: number;
  schedule_time: string;
  program_group: string;
  submitted_at: string | null;
  created_at: string;
  director_feedback_sent_at?: string | null;
};

export function InformesTable({ reports }: { reports: Report[] }) {
  const { t, locale } = useLanguage();
  const dateLocale = locale === "es" ? "es-VE" : "en-US";

  if (!reports.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center">
        <p className="text-4xl">📋</p>
        <p className="mt-3 font-semibold text-slate-700">{t("informes.emptyTitle")}</p>
        <p className="mt-1 text-sm text-slate-500">{t("informes.emptyHint")}</p>
        <Link
          href="/profesor/grupos"
          className="mt-4 inline-flex rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-[var(--primary-light)]"
        >
          {t("informes.goGroups")}
        </Link>
      </div>
    );
  }

  return (
    <div className="data-table-wrap">
      <table className="text-sm">
        <thead className="text-left">
          <tr>
            <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">
              {t("table.level")}
            </th>
            <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">
              {t("common.group")}
            </th>
            <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">
              {t("table.schedule")}
            </th>
            <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">
              {t("table.status")}
            </th>
            <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">
              {t("common.date")}
            </th>
            <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">
              {t("table.action")}
            </th>
          </tr>
        </thead>
        <tbody>
          {reports.map((r) => (
            <tr
              key={r.id}
              className="border-t border-slate-100 transition hover:bg-[var(--primary)]/[0.03]"
            >
              <td className="px-4 py-3.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary)]/10 text-xs font-bold text-[var(--primary)]">
                  {String(r.level_number).padStart(2, "0")}
                </span>
              </td>
              <td className="px-4 py-3.5 font-medium text-slate-700">
                {programGroupLabel(r.program_group)}
              </td>
              <td className="px-4 py-3.5 text-slate-600">{r.schedule_time}</td>
              <td className="px-4 py-3.5">
                <span
                  className={`badge ${
                    r.status === "submitted"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {r.status === "submitted"
                    ? t("informes.submittedBadge")
                    : t("informes.draftBadge")}
                </span>
                {r.director_feedback_sent_at ? (
                  <span className="ml-2 badge bg-[var(--gold-soft)] text-amber-900">
                    {t("informes.feedback")}
                  </span>
                ) : null}
              </td>
              <td className="px-4 py-3.5 text-slate-500">
                {(r.submitted_at
                  ? new Date(r.submitted_at)
                  : new Date(r.created_at)
                ).toLocaleDateString(dateLocale)}
              </td>
              <td className="px-4 py-3.5">
                <Link
                  href={`/profesor/informe/${r.id}`}
                  className="inline-flex rounded-lg bg-[var(--primary)]/10 px-3 py-1.5 text-xs font-bold text-[var(--primary)] transition hover:bg-[var(--primary)]/15"
                >
                  {t("informes.open")}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
