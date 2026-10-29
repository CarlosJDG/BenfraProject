"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Modal } from "@/components/Modal";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import {
  INSTITUTION_PAGE_SIZE,
  RANKING_TOP_N,
  type RankingEntry,
  type RankingPeriodView,
} from "@/lib/student-ranking";

/** Medallas estilo mockup aprobado (oro / plata / bronce / navy). */
function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="relative inline-flex h-10 w-9 shrink-0 items-center justify-center" aria-label="1">
        <svg viewBox="0 0 36 40" className="h-10 w-9 drop-shadow-sm" aria-hidden>
          <path d="M10 2h6l2 10H8L10 2z" fill="#c9a227" />
          <path d="M20 2h6l-2 10h-6L20 2z" fill="#1e3a5f" />
          <circle cx="18" cy="24" r="12" fill="url(#rkGold)" stroke="#b8860b" strokeWidth="1.5" />
          <text x="18" y="28" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f2440">
            1
          </text>
          <defs>
            <linearGradient id="rkGold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffe08a" />
              <stop offset="100%" stopColor="#d4a843" />
            </linearGradient>
          </defs>
        </svg>
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="relative inline-flex h-10 w-9 shrink-0 items-center justify-center" aria-label="2">
        <svg viewBox="0 0 36 40" className="h-10 w-9 drop-shadow-sm" aria-hidden>
          <path d="M10 2h6l2 10H8L10 2z" fill="#94a3b8" />
          <path d="M20 2h6l-2 10h-6L20 2z" fill="#64748b" />
          <circle cx="18" cy="24" r="12" fill="url(#rkSilver)" stroke="#64748b" strokeWidth="1.5" />
          <text x="18" y="28" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e293b">
            2
          </text>
          <defs>
            <linearGradient id="rkSilver" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f1f5f9" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>
          </defs>
        </svg>
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="relative inline-flex h-10 w-9 shrink-0 items-center justify-center" aria-label="3">
        <svg viewBox="0 0 36 40" className="h-10 w-9 drop-shadow-sm" aria-hidden>
          <path d="M10 2h6l2 10H8L10 2z" fill="#b45309" />
          <path d="M20 2h6l-2 10h-6L20 2z" fill="#78350f" />
          <circle cx="18" cy="24" r="12" fill="url(#rkBronze)" stroke="#92400e" strokeWidth="1.5" />
          <text x="18" y="28" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
            3
          </text>
          <defs>
            <linearGradient id="rkBronze" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fdba74" />
              <stop offset="100%" stopColor="#c2410c" />
            </linearGradient>
          </defs>
        </svg>
      </span>
    );
  }
  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-sm font-bold text-white shadow-sm ring-2 ring-[var(--primary)]/20"
      aria-label={String(rank)}
    >
      {rank}
    </span>
  );
}

function RankingList({
  entries,
  emptyMessage,
}: {
  entries: RankingEntry[];
  emptyMessage: string;
}) {
  const { t } = useLanguage();

  if (!entries.length) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[280px] text-center text-sm">
        <thead className="sticky top-0 z-[1] bg-white">
          <tr className="border-b border-slate-200">
            <th className="w-11 bg-white py-2.5 px-2 text-center font-semibold text-[var(--primary-dark)]" scope="col">
              <span className="sr-only">{t("moh.rank")}</span>
            </th>
            <th className="bg-white py-2.5 px-3 text-center text-xs font-bold uppercase tracking-wide text-[var(--primary-dark)]">
              {t("moh.name")}
            </th>
            <th className="bg-white py-2.5 px-3 text-center text-xs font-bold uppercase tracking-wide text-[var(--primary-dark)]">
              {t("moh.level")}
            </th>
            <th className="bg-white py-2.5 px-3 text-center text-xs font-bold uppercase tracking-wide text-[var(--primary-dark)]">
              {t("moh.average")}
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr
              key={`${entry.rank}-${entry.ciNormalized}`}
              className={`border-b border-slate-100 last:border-0 ${
                entry.rank === 1 ? "bg-[var(--gold-soft)]/50" : ""
              }`}
            >
              <td className="py-2.5 px-2 text-center align-middle">
                <span className="inline-flex justify-center">
                  <RankBadge rank={entry.rank} />
                </span>
              </td>
              <td className="py-2.5 px-3 text-center align-middle font-semibold text-[var(--primary-dark)]">
                {entry.fullName}
              </td>
              <td className="py-2.5 px-3 text-center align-middle font-medium text-slate-700">
                {String(entry.levelNumber).padStart(2, "0")}
              </td>
              <td className="py-2.5 px-3 text-center align-middle font-bold text-[var(--accent)]">
                {entry.averagePercent.toFixed(1)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StudentRankingPanel({
  ranking,
  history = [],
  showHistory = false,
  variant = "top10",
}: {
  ranking: RankingPeriodView;
  history?: RankingPeriodView[];
  /** Solo director */
  showHistory?: boolean;
  /** institution = toda la institución (director), top10 = ≥90% Top N */
  variant?: "top10" | "institution";
}) {
  const { t } = useLanguage();
  const [openHistory, setOpenHistory] = useState(false);
  const [page, setPage] = useState(1);

  const historyItems = (history.length ? history : [ranking])
    .slice()
    .sort((a, b) => b.yearMonth.localeCompare(a.yearMonth));

  const isInstitution = variant === "institution";
  const pageSize = INSTITUTION_PAGE_SIZE;
  const total = ranking.entries.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);

  const visibleEntries = useMemo(() => {
    if (!isInstitution) return ranking.entries;
    const start = (safePage - 1) * pageSize;
    return ranking.entries.slice(start, start + pageSize);
  }, [isInstitution, ranking.entries, safePage, pageSize]);

  const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to = Math.min(safePage * pageSize, total);

  const subtitle = isInstitution
    ? t("moh.institutionSubtitle", { label: ranking.label })
    : ranking.label;

  return (
    <>
      <section className="flex max-h-[min(70vh,36rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-sm)]">
        <div className="sticky top-0 z-10 flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white px-4 py-4 sm:px-5">
          <div className="flex min-w-0 items-start gap-3">
            <Image
              src="/logo.jpeg"
              alt="Benfra"
              width={52}
              height={52}
              className="h-13 w-13 shrink-0 rounded-full object-cover ring-2 ring-[var(--gold)]/50"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-[var(--primary-dark)]">{t("moh.title")}</h2>
                <span className="rounded-full bg-[var(--gold)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[var(--primary-dark)]">
                  {isInstitution
                    ? t("moh.institutionBadge")
                    : t("moh.topBadge", { n: RANKING_TOP_N })}
                </span>
              </div>
              <p className="mt-1 text-sm font-medium text-slate-600">{subtitle}</p>
            </div>
          </div>

          {showHistory ? (
            <button
              type="button"
              onClick={() => setOpenHistory(true)}
              className="rounded-full border border-[var(--primary)]/25 bg-white px-3.5 py-2 text-xs font-semibold text-[var(--primary)] transition hover:bg-[var(--primary)]/5"
            >
              {t("moh.records")}
            </button>
          ) : null}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
          <RankingList
            entries={visibleEntries}
            emptyMessage={
              isInstitution ? t("moh.emptyInstitution") : t("moh.empty")
            }
          />
        </div>

        {isInstitution && total > 0 ? (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/80 px-4 py-3 sm:px-5">
            <p className="text-xs font-semibold text-[var(--primary-dark)]">
              {t("moh.showing", { from, to, total })}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[var(--primary)] transition enabled:hover:bg-[var(--primary)]/5 disabled:cursor-not-allowed disabled:text-slate-300"
              >
                {t("moh.prev")}
              </button>
              <span className="text-xs font-bold text-[var(--primary-dark)]">
                {t("moh.page", { page: safePage, pages: totalPages })}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[var(--primary)] transition enabled:hover:bg-[var(--primary)]/5 disabled:cursor-not-allowed disabled:text-slate-300"
              >
                {t("moh.next")}
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {showHistory ? (
        <Modal
          open={openHistory}
          onClose={() => setOpenHistory(false)}
          title={t("moh.records")}
          subtitle={t("moh.recordsSubtitle", { n: RANKING_TOP_N })}
          size="2xl"
          accent="navy"
        >
          <div className="max-h-[min(70vh,36rem)] space-y-6 overflow-y-auto overscroll-contain pr-1">
            {historyItems.map((period) => (
              <div key={period.yearMonth}>
                <p className="mb-2 text-sm font-bold text-[var(--accent)]">
                  {period.label}
                  <span className="ml-2 font-medium text-slate-500">
                    {t("moh.of", {
                      count: period.entries.length,
                      total: RANKING_TOP_N,
                    })}
                  </span>
                </p>
                <RankingList entries={period.entries} emptyMessage={t("moh.empty")} />
              </div>
            ))}
          </div>
        </Modal>
      ) : null}
    </>
  );
}
