"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, Card } from "@/components/ui";

type Session = {
  id: string;
  session_date: string;
  topic: string;
  dynamic: string | null;
  class_number: number | null;
};

export function ConversationalSessionForm({ courseId }: { courseId: string }) {
  const router = useRouter();
  const { t } = useLanguage();
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [topic, setTopic] = useState("");
  const [dynamic, setDynamic] = useState("");
  const [classNumber, setClassNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const res = await fetch("/api/profesor/conversacional/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId,
        sessionDate,
        topic,
        dynamic: dynamic || null,
        classNumber: classNumber ? Number(classNumber) : null,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError((data as { error?: string }).error ?? t("conv.createError"));
      setBusy(false);
      return;
    }

    const sessionId = (data as { session?: { id: string } }).session?.id;
    setBusy(false);
    if (sessionId) {
      router.push(`/profesor/conversacional/sesion/${sessionId}`);
      router.refresh();
      return;
    }
    router.refresh();
  }

  return (
    <Card>
      <h2 className="text-sm font-bold text-[var(--primary-dark)]">{t("conv.newClass")}</h2>
      <p className="mt-1 text-sm text-slate-600">{t("conv.newClassHint")}</p>
      <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="font-medium text-slate-700">{t("conv.date")}</span>
          <input
            type="date"
            required
            value={sessionDate}
            onChange={(e) => setSessionDate(e.target.value)}
            className="input-field mt-1"
          />
        </label>
        <label className="text-sm">
          <span className="font-medium text-slate-700">{t("conv.classNumber")}</span>
          <input
            type="number"
            min={1}
            value={classNumber}
            onChange={(e) => setClassNumber(e.target.value)}
            className="input-field mt-1"
            placeholder="1"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          <span className="font-medium text-slate-700">{t("conv.topic")}</span>
          <input
            required
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="input-field mt-1"
            placeholder="Ej: Travel and leisure"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          <span className="font-medium text-slate-700">{t("conv.dynamic")}</span>
          <input
            value={dynamic}
            onChange={(e) => setDynamic(e.target.value)}
            className="input-field mt-1"
            placeholder="Ej: Role-play / Debate"
          />
        </label>
        {error ? <p className="sm:col-span-2 text-sm text-red-600">{error}</p> : null}
        <div className="sm:col-span-2">
          <Button type="submit" disabled={busy}>
            {busy ? t("common.creating") : t("conv.createGrade")}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function ConversationalSessionsList({
  sessions,
}: {
  courseId?: string;
  sessions: Session[];
}) {
  const router = useRouter();
  const { t, locale } = useLanguage();
  const dateLocale = locale === "es" ? "es-VE" : "en-US";
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function remove(sessionId: string) {
    if (!confirm(t("conv.deleteConfirm"))) return;
    setBusyId(sessionId);
    setError(null);

    const res = await fetch(`/api/profesor/conversacional/sessions/${sessionId}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError((data as { error?: string }).error ?? t("conv.deleteError"));
      setBusyId(null);
      return;
    }

    setBusyId(null);
    router.refresh();
  }

  if (!sessions.length) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-sm text-slate-600">
        {t("conv.emptySessions")}
      </p>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-sm)]">
      <div className="border-b border-slate-100 px-4 py-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-[var(--primary-dark)]">
          {t("conv.sessionsTitle")}
        </h2>
      </div>
      {error ? <p className="px-4 pt-3 text-sm text-red-600">{error}</p> : null}
      <div className="table-scroll">
        <table className="min-w-[520px] text-sm">
          <thead>
            <tr className="bg-[var(--primary)] text-white">
              <th className="px-3 py-2 text-left">DATE</th>
              <th className="px-3 py-2 text-left">TOPICS</th>
              <th className="px-3 py-2 text-left">DYNAMIC</th>
              <th className="px-3 py-2 text-left">{t("common.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => (
              <tr key={s.id} className="border-t border-slate-100">
                <td className="px-3 py-2 whitespace-nowrap text-slate-700">
                  {new Date(s.session_date + "T12:00:00").toLocaleDateString(dateLocale)}
                </td>
                <td className="px-3 py-2 text-slate-800">
                  {s.class_number ? `CLASS ${s.class_number}: ` : ""}
                  {s.topic}
                </td>
                <td className="px-3 py-2 text-slate-600">{s.dynamic ?? "—"}</td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/profesor/conversacional/sesion/${s.id}`}
                      className="font-semibold text-[var(--primary)] underline"
                    >
                      {t("conv.grade")}
                    </Link>
                    <button
                      type="button"
                      disabled={busyId === s.id}
                      onClick={() => void remove(s.id)}
                      className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                    >
                      {t("common.delete")}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
