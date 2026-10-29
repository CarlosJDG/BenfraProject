"use client";

import { useMemo, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, Card } from "@/components/ui";
import { isValidDocumentId } from "@/lib/identity";

type LevelRow = {
  displayLevel: number;
  levelNumber: number | null;
  cefr: string;
  score: number | null;
  fromReport?: boolean;
};

export function DirectorRecordForm() {
  const { t } = useLanguage();
  const [documentId, setDocumentId] = useState("");
  const [track, setTrack] = useState<"intermedio-avanzado" | "avanzado">(
    "intermedio-avanzado"
  );
  const [fullName, setFullName] = useState<string | null>(null);
  const [enrolledAvanzado, setEnrolledAvanzado] = useState(false);
  const [levels, setLevels] = useState<LevelRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const average = useMemo(() => {
    const scored = levels.filter((r) => r.score != null).map((r) => r.score as number);
    if (!scored.length) return null;
    return Math.round((scored.reduce((a, b) => a + b, 0) / scored.length) * 10) / 10;
  }, [levels]);

  async function loadStudent(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    if (!isValidDocumentId(documentId)) {
      setError(t("record.invalidDoc"));
      setLoading(false);
      return;
    }

    const res = await fetch(
      `/api/director/record?documentId=${encodeURIComponent(documentId.trim())}&track=${track}`
    );
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? t("record.loadError"));
      setFullName(null);
      setLevels([]);
      setLoading(false);
      return;
    }

    setFullName(data.fullName);
    setEnrolledAvanzado(Boolean(data.enrolledAvanzado));
    setLevels(data.levels ?? []);
    setLoading(false);
  }

  function updateScore(displayLevel: number, value: string) {
    setLevels((prev) =>
      prev.map((row) =>
        row.displayLevel === displayLevel
          ? {
              ...row,
              score: value.trim() === "" ? null : Number(value),
            }
          : row
      )
    );
  }

  async function saveScores(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName) return;
    setLoading(true);
    setError(null);
    setMessage(null);

    const res = await fetch("/api/director/record", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        documentId: documentId.trim(),
        track,
        enrolledAvanzado,
        scores: levels.map((l) => ({
          displayLevel: l.displayLevel,
          score: l.score,
          fromReport: Boolean(l.fromReport),
        })),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? t("record.saveError"));
      setLoading(false);
      return;
    }
    setMessage(t("record.saved"));
    setLoading(false);
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="mb-1 text-lg font-bold text-[var(--primary-dark)]">
          {t("record.searchTitle")}
        </h2>
        <p className="mb-4 text-sm text-slate-500">{t("record.searchHint")}</p>
        <p className="mb-4 text-sm text-slate-600">{t("record.officialTracks")}</p>
        <form onSubmit={loadStudent} className="grid gap-3 sm:grid-cols-3">
          <input
            required
            value={documentId}
            onChange={(e) => setDocumentId(e.target.value.toUpperCase())}
            placeholder={t("record.docPlaceholder")}
            className="input-field text-sm sm:col-span-2"
          />
          <select
            value={track}
            onChange={(e) =>
              setTrack(e.target.value as "intermedio-avanzado" | "avanzado")
            }
            className="input-field text-sm"
          >
            <option value="intermedio-avanzado">{t("record.trackIA")}</option>
            <option value="avanzado">{t("record.trackAdv")}</option>
          </select>
          <Button type="submit" disabled={loading} className="sm:col-span-3">
            {loading ? t("record.searching") : t("record.loadStudent")}
          </Button>
        </form>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </Card>

      {fullName && (
        <Card>
          <form onSubmit={saveScores} className="space-y-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-wide text-[var(--primary)]">
                {fullName}
              </p>
              <p className="text-sm text-slate-500">
                {t("record.document", { doc: documentId.toUpperCase() })}
              </p>
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={enrolledAvanzado}
                onChange={(e) => setEnrolledAvanzado(e.target.checked)}
              />
              {t("record.enrolledAdv")}
            </label>

            <div className="table-scroll rounded-lg border border-slate-200">
              <table className="text-sm">
                <thead className="bg-slate-100 text-left">
                  <tr>
                    <th className="px-3 py-2">{t("table.level")}</th>
                    <th className="px-3 py-2">CEFR</th>
                    <th className="px-3 py-2">{t("table.score")}</th>
                    <th className="px-3 py-2">{t("record.origin")}</th>
                  </tr>
                </thead>
                <tbody>
                  {levels.map((row) => (
                    <tr key={row.displayLevel} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-semibold">
                        {String(row.displayLevel).padStart(2, "0")}
                      </td>
                      <td className="px-3 py-2">{row.cefr}</td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step={0.1}
                          value={row.score ?? ""}
                          disabled={Boolean(row.fromReport)}
                          onChange={(e) => updateScore(row.displayLevel, e.target.value)}
                          className="input-field w-28 text-sm disabled:bg-slate-100"
                          placeholder="—"
                          title={row.fromReport ? t("record.fromReportTitle") : undefined}
                        />
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-500">
                        {row.fromReport ? t("record.fromReport") : t("record.manual")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border-2 border-slate-300 bg-slate-100 px-4 py-3">
              <div className="flex flex-wrap items-center justify-center gap-6 text-sm font-bold text-[var(--primary-dark)]">
                <span>{t("record.average")}</span>
                <span>{average != null ? `${average}%` : "—"}</span>
              </div>
            </div>

            <Button type="submit" disabled={loading}>
              {loading ? t("common.saving") : t("record.save")}
            </Button>
            {message && <p className="text-sm text-emerald-700">{message}</p>}
          </form>
        </Card>
      )}
    </div>
  );
}
