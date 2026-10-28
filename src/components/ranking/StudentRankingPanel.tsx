"use client";

import Image from "next/image";
import { useState } from "react";
import { Modal } from "@/components/Modal";
import type { RankingEntry, RankingPeriodView } from "@/lib/student-ranking";

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#f5d76e] to-[#d4a843] text-sm font-bold text-[#0f2440] shadow-sm"
        aria-label="Puesto 1"
      >
        1
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-slate-200 to-slate-400 text-sm font-bold text-slate-800 shadow-sm"
        aria-label="Puesto 2"
      >
        2
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-amber-600 to-amber-800 text-sm font-bold text-white shadow-sm"
        aria-label="Puesto 3"
      >
        3
      </span>
    );
  }
  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-sm font-bold text-white shadow-sm"
      aria-label={`Puesto ${rank}`}
    >
      {rank}
    </span>
  );
}

function RankingList({ entries }: { entries: RankingEntry[] }) {
  if (!entries.length) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
        Aún no hay estudiantes con promedio general de 90% o más en este periodo.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[280px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
            <th className="w-12 py-2 pr-2 font-semibold">#</th>
            <th className="py-2 pr-2 font-semibold">Nombre</th>
            <th className="py-2 pr-2 font-semibold">Nivel</th>
            <th className="py-2 text-right font-semibold">Promedio</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr
              key={`${entry.rank}-${entry.ciNormalized}`}
              className={`border-b border-slate-50 last:border-0 ${
                entry.rank === 1 ? "bg-[var(--gold-soft)]/40" : ""
              }`}
            >
              <td className="py-2.5 pr-2 align-middle">
                <RankBadge rank={entry.rank} />
              </td>
              <td className="py-2.5 pr-2 align-middle font-semibold text-[var(--primary-dark)]">
                {entry.fullName}
              </td>
              <td className="py-2.5 pr-2 align-middle text-slate-600">
                {String(entry.levelNumber).padStart(2, "0")}
              </td>
              <td className="py-2.5 text-right align-middle font-bold text-[var(--accent)]">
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
}: {
  ranking: RankingPeriodView;
  history?: RankingPeriodView[];
  /** Solo director */
  showHistory?: boolean;
}) {
  const [openHistory, setOpenHistory] = useState(false);
  const historyItems = history.filter((h) => h.yearMonth !== ranking.yearMonth);

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-sm)]">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white px-4 py-4 sm:px-5">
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
                <h2 className="text-lg font-bold text-[var(--primary-dark)]">
                  Ranking de estudiantes
                </h2>
                <span className="rounded-full bg-[var(--gold)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[var(--primary-dark)]">
                  Top 5
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-500">{ranking.label}</p>
            </div>
          </div>

          {showHistory ? (
            <button
              type="button"
              onClick={() => setOpenHistory(true)}
              className="rounded-full border border-[var(--primary)]/25 bg-white px-3.5 py-2 text-xs font-semibold text-[var(--primary)] transition hover:bg-[var(--primary)]/5"
            >
              Historial de rankings
            </button>
          ) : null}
        </div>

        <div className="px-4 py-4 sm:px-5">
          <RankingList entries={ranking.entries} />
        </div>
      </section>

      {showHistory ? (
        <Modal
          open={openHistory}
          onClose={() => setOpenHistory(false)}
          title="Historial de rankings"
          subtitle="Top 5 por promedio general · periodos publicados"
          size="lg"
          accent="navy"
        >
          {!historyItems.length ? (
            <p className="text-sm text-slate-600">
              Todavía no hay periodos anteriores publicados.
            </p>
          ) : (
            <div className="space-y-5">
              {historyItems.map((period) => (
                <div key={period.yearMonth}>
                  <p className="mb-2 text-sm font-bold text-[var(--accent)]">{period.label}</p>
                  <RankingList entries={period.entries} />
                </div>
              ))}
            </div>
          )}
        </Modal>
      ) : null}
    </>
  );
}
