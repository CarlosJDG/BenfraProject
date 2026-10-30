"use client";

import Link from "next/link";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import type { AcademicRecord } from "@/lib/student-academic";
import { StudentRecordPdfButton } from "@/components/estudiante/StudentRecordPdfButton";

/** Official certification view: LEVEL | SCORE | CEFR + AVERAGE */
export function AcademicRecordTable({ record }: { record: AcademicRecord }) {
  const { t } = useLanguage();
  const hasScores = record.rows.some((r) => r.score != null);
  const mid = record.trackId === "intermedio-avanzado" ? 9 : record.rows.length;
  const first = record.rows.slice(0, mid);
  const second = record.rows.slice(mid);

  function TableBlock({ rows }: { rows: AcademicRecord["rows"] }) {
    if (!rows.length) return null;
    return (
      <div className="table-scroll">
        <table className="min-w-[320px] text-sm">
          <thead>
            <tr className="bg-[var(--primary)] text-white">
              <th className="px-4 py-2.5 text-center font-bold">{t("recordUi.level")}</th>
              <th className="px-4 py-2.5 text-center font-bold">{t("recordUi.score")}</th>
              <th className="px-4 py-2.5 text-center font-bold">CEFR</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={`${row.displayLevel}-${row.cefr}`}
                className="border-t border-slate-100 odd:bg-white even:bg-slate-50/80"
              >
                <td className="px-4 py-2 text-center font-medium text-slate-800">
                  {row.displayLevel}
                </td>
                <td className="px-4 py-2 text-center text-slate-700">
                  {row.score != null ? `${row.score}%` : "%"}
                </td>
                <td className="px-4 py-2 text-center font-semibold text-slate-800">{row.cefr}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-sm)]">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
          <h2 className="text-lg font-bold uppercase tracking-wide text-[var(--primary-dark)]">
            {t("recordUi.certTitle")}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {record.courseTitle} · {record.mcerLabel}
          </p>
        </div>

        <TableBlock rows={first} />
        {second.length ? (
          <div className="border-t border-slate-200">
            <TableBlock rows={second} />
          </div>
        ) : null}

        <div className="border-t-2 border-slate-300 bg-slate-100 px-4 py-3">
          <div className="flex flex-wrap items-center justify-center gap-6 text-sm font-bold text-[var(--primary-dark)]">
            <span>{t("recordUi.average")}</span>
            <span>{record.average != null ? `${record.average}%` : "—"}</span>
          </div>
        </div>
      </div>

      {!hasScores ? (
        <p className="text-sm text-slate-600">
          {record.trackId === "avanzado"
            ? t("recordUi.emptyAdvanced")
            : t("recordUi.emptyScores")}
        </p>
      ) : null}

      <div className="flex justify-end">
        <StudentRecordPdfButton
          trackId={record.trackId}
          label={t("recordUi.downloadCert")}
        />
      </div>
    </div>
  );
}

export function ConversationalSessionsTable({
  sessions,
}: {
  sessions: {
    id: string;
    sessionDate: string;
    topic: string;
    dynamic: string | null;
    classNumber: number | null;
  }[];
}) {
  const { t, locale } = useLanguage();
  const dateLocale = locale === "es" ? "es-VE" : "en-US";

  if (!sessions.length) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-sm text-slate-600">
        {t("recordUi.noConversational")}
      </p>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-sm)]">
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
        <h2 className="text-lg font-bold uppercase tracking-wide text-[var(--primary-dark)]">
          Conversational English
        </h2>
      </div>
      <div className="table-scroll">
        <table className="min-w-[480px] text-sm">
          <thead>
            <tr className="bg-[var(--primary)] text-white">
              <th className="px-3 py-2.5 text-left">DATE</th>
              <th className="px-3 py-2.5 text-left">TOPICS</th>
              <th className="px-3 py-2.5 text-left">DYNAMIC</th>
              <th className="px-3 py-2.5 text-left">PERFORMANCE</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => (
              <tr key={s.id} className="border-t border-slate-100">
                <td className="px-3 py-2 whitespace-nowrap text-slate-700">
                  {new Date(s.sessionDate).toLocaleDateString(dateLocale)}
                </td>
                <td className="px-3 py-2 text-slate-800">
                  {s.classNumber ? `CLASS ${s.classNumber}: ` : ""}
                  {s.topic}
                </td>
                <td className="px-3 py-2 text-slate-600">{s.dynamic ?? "—"}</td>
                <td className="px-3 py-2">
                  <Link
                    href={`/estudiante/record/conversacional/${s.id}`}
                    className="font-semibold text-[var(--primary)] underline hover:text-[var(--primary-light)]"
                  >
                    PERFORMANCE
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
