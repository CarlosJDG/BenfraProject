"use client";

import { useMemo, useState } from "react";
import { Button, Card } from "@/components/ui";
import { formatDocumentHint, isValidDocumentId } from "@/lib/identity";

type LevelRow = {
  displayLevel: number;
  levelNumber: number | null;
  cefr: string;
  score: number | null;
  fromReport?: boolean;
};

export function DirectorRecordForm() {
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
      setError("Documento inválido.");
      setLoading(false);
      return;
    }

    const res = await fetch(
      `/api/director/record?documentId=${encodeURIComponent(documentId.trim())}&track=${track}`
    );
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "No se pudo cargar.");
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
      setError(data.error ?? "No se pudo guardar.");
      setLoading(false);
      return;
    }
    setMessage("Récord guardado. El estudiante lo verá en su portal.");
    setLoading(false);
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="mb-1 text-lg font-bold text-[var(--primary-dark)]">
          Buscar estudiante
        </h2>
        <p className="mb-4 text-sm text-slate-500">
          Carga notas de niveles anteriores para armar la certificación. Las notas de informes
          enviados tienen prioridad sobre estas.
        </p>
        <p className="mb-4 text-sm text-slate-600">
          Solo aparecen las <strong>dos certificaciones oficiales</strong> (Intermedio–Avanzado 18
          niveles y Avanzado C1). El inglés conversacional se gestiona aparte, en{" "}
          <strong>Conversacional</strong> del menú del profesor.
        </p>
        <form onSubmit={loadStudent} className="grid gap-3 sm:grid-cols-3">
          <input
            required
            value={documentId}
            onChange={(e) => setDocumentId(e.target.value.toUpperCase())}
            placeholder="Documento del estudiante"
            className="input-field text-sm sm:col-span-2"
            title={formatDocumentHint()}
          />
          <select
            value={track}
            onChange={(e) =>
              setTrack(e.target.value as "intermedio-avanzado" | "avanzado")
            }
            className="input-field text-sm"
          >
            <option value="intermedio-avanzado">Intermedio - Avanzado (1–18)</option>
            <option value="avanzado">Avanzado C1 (1–4)</option>
          </select>
          <Button type="submit" disabled={loading} className="sm:col-span-3">
            {loading ? "Buscando…" : "Cargar alumno"}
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
              <p className="text-sm text-slate-500">Documento: {documentId.toUpperCase()}</p>
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={enrolledAvanzado}
                onChange={(e) => setEnrolledAvanzado(e.target.checked)}
              />
              Inscrito en programa Avanzado (muestra esa sección en el portal del estudiante)
            </label>

            <div className="table-scroll rounded-lg border border-slate-200">
              <table className="text-sm">
                <thead className="bg-slate-100 text-left">
                  <tr>
                    <th className="px-3 py-2">Nivel</th>
                    <th className="px-3 py-2">CEFR</th>
                    <th className="px-3 py-2">Puntuación %</th>
                    <th className="px-3 py-2">Origen</th>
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
                          title={
                            row.fromReport
                              ? "Nota del informe enviado (no editable aquí)"
                              : undefined
                          }
                        />
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-500">
                        {row.fromReport ? "Informe" : "Manual"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border-2 border-slate-300 bg-slate-100 px-4 py-3">
              <div className="flex flex-wrap items-center justify-center gap-6 text-sm font-bold text-[var(--primary-dark)]">
                <span>PROMEDIO</span>
                <span>{average != null ? `${average}%` : "—"}</span>
              </div>
            </div>

            <Button type="submit" disabled={loading}>
              {loading ? "Guardando…" : "Guardar récord"}
            </Button>
            {message && <p className="text-sm text-emerald-700">{message}</p>}
          </form>
        </Card>
      )}
    </div>
  );
}
