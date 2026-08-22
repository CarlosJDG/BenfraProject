"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Button, Card } from "@/components/ui";

export type GradeStudent = {
  studentId: string;
  fullName: string;
  ci: string | null;
  rowNumber: number;
  fluency: number | null;
  accuracy: number | null;
  selfConfidence: number | null;
  grammar: number | null;
  pronunciation: number | null;
};

type SessionMeta = {
  id: string;
  session_date: string;
  topic: string;
  dynamic: string | null;
  class_number: number | null;
  course_id: string;
};

function ScoreInput({
  value,
  onChange,
  min,
  max,
  step = 1,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  min: number;
  max: number;
  step?: number;
}) {
  return (
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      value={value ?? ""}
      onChange={(e) => {
        const raw = e.target.value;
        if (raw === "") {
          onChange(null);
          return;
        }
        const n = Number(raw);
        onChange(Number.isFinite(n) ? n : null);
      }}
      className="input-field w-16 px-1.5 py-1 text-center text-sm"
    />
  );
}

export function ConversationalGradesForm({
  session,
  initialStudents,
  courseLabel,
}: {
  session: SessionMeta;
  initialStudents: GradeStudent[];
  courseLabel: string;
}) {
  const [rows, setRows] = useState(initialStudents);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const gradedCount = useMemo(
    () =>
      rows.filter(
        (r) =>
          r.fluency != null ||
          r.accuracy != null ||
          r.selfConfidence != null ||
          r.grammar != null ||
          r.pronunciation != null
      ).length,
    [rows]
  );

  function update(studentId: string, patch: Partial<GradeStudent>) {
    setRows((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, ...patch } : r)));
  }

  async function save() {
    setBusy(true);
    setMessage(null);
    setError(null);

    const res = await fetch(`/api/profesor/conversacional/sessions/${session.id}/grades`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grades: rows.map((r) => ({
          studentId: r.studentId,
          fluency: r.fluency,
          accuracy: r.accuracy,
          selfConfidence: r.selfConfidence,
          grammar: r.grammar,
          pronunciation: r.pronunciation,
        })),
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError((data as { error?: string }).error ?? "No se pudo guardar.");
      setBusy(false);
      return;
    }

    setMessage(`Guardado. ${gradedCount} alumno(s) con desempeño.`);
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href={`/profesor/conversacional/${session.course_id}`}
            className="text-sm font-semibold text-[var(--primary)] hover:underline"
          >
            ← Volver a clases
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-[var(--primary-dark)]">
            Performance — Conversational
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {courseLabel} ·{" "}
            {session.class_number ? `Class ${session.class_number}: ` : ""}
            {session.topic} ·{" "}
            {new Date(session.session_date + "T12:00:00").toLocaleDateString("es-VE")}
          </p>
          {session.dynamic ? (
            <p className="text-xs text-slate-500">Dynamic: {session.dynamic}</p>
          ) : null}
        </div>
        <Button type="button" disabled={busy} onClick={() => void save()}>
          {busy ? "Guardando…" : "Guardar calificaciones"}
        </Button>
      </div>

      <Card>
        <p className="text-xs text-slate-500">
          Escala: Fluency / Accuracy / Self-Confidence = 1–5 · Grammar / Pronunciation = 0–5 (decimales
          ok). Deja vacío si el alumno no asistió.
        </p>
      </Card>

      {message ? <p className="text-sm font-medium text-emerald-700">{message}</p> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {!rows.length ? (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-sm text-slate-600">
          Este grupo no tiene alumnos. El director debe registrarlos primero.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-sm)]">
          <table className="w-full min-w-[780px] text-sm">
            <thead>
              <tr className="bg-[var(--primary)] text-left text-white">
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Alumno</th>
                <th className="px-2 py-2 text-center">Fluency</th>
                <th className="px-2 py-2 text-center">Accuracy</th>
                <th className="px-2 py-2 text-center">Confidence</th>
                <th className="px-2 py-2 text-center">Grammar</th>
                <th className="px-2 py-2 text-center">Pronunc.</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.studentId} className="border-t border-slate-100 odd:bg-white even:bg-slate-50/70">
                  <td className="px-3 py-2 text-slate-500">{r.rowNumber}</td>
                  <td className="px-3 py-2">
                    <p className="font-medium text-slate-800">{r.fullName}</p>
                    {r.ci ? <p className="text-xs text-slate-500">Doc. {r.ci}</p> : null}
                  </td>
                  <td className="px-2 py-2 text-center">
                    <ScoreInput
                      value={r.fluency}
                      min={1}
                      max={5}
                      onChange={(v) => update(r.studentId, { fluency: v })}
                    />
                  </td>
                  <td className="px-2 py-2 text-center">
                    <ScoreInput
                      value={r.accuracy}
                      min={1}
                      max={5}
                      onChange={(v) => update(r.studentId, { accuracy: v })}
                    />
                  </td>
                  <td className="px-2 py-2 text-center">
                    <ScoreInput
                      value={r.selfConfidence}
                      min={1}
                      max={5}
                      onChange={(v) => update(r.studentId, { selfConfidence: v })}
                    />
                  </td>
                  <td className="px-2 py-2 text-center">
                    <ScoreInput
                      value={r.grammar}
                      min={0}
                      max={5}
                      step={0.1}
                      onChange={(v) => update(r.studentId, { grammar: v })}
                    />
                  </td>
                  <td className="px-2 py-2 text-center">
                    <ScoreInput
                      value={r.pronunciation}
                      min={0}
                      max={5}
                      step={0.1}
                      onChange={(v) => update(r.studentId, { pronunciation: v })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex justify-end">
        <Button type="button" disabled={busy || !rows.length} onClick={() => void save()}>
          {busy ? "Guardando…" : "Guardar calificaciones"}
        </Button>
      </div>
    </div>
  );
}
