"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useConfirm } from "@/components/ConfirmProvider";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Modal } from "@/components/Modal";
import { Alert, Button, Card, PageHeader } from "@/components/ui";
import { programGroupLabel } from "@/lib/program-groups";

export type EnrollmentHistoryItem = {
  courseId: string;
  period: string;
  programGroup: string;
  levelNumber: number;
  scheduleTime: string;
  courseActive: boolean;
  enrolledAt: string;
};

export type StudentHistoricRow = {
  ciNormalized: string;
  documentDisplay: string;
  fullName: string;
  phone: string | null;
  enrollmentActive: boolean;
  currentCourseLabel: string | null;
  history: EnrollmentHistoryItem[];
  lastSeenAt: string | null;
};

type CourseOption = { id: string; label: string };

export function EstudiantesHistoricoManager({
  initialRows,
  activeCourses,
}: {
  initialRows: StudentHistoricRow[];
  activeCourses: CourseOption[];
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const { t } = useLanguage();
  const [rows, setRows] = useState(initialRows);
  const [filter, setFilter] = useState<"all" | "active" | "paused">("all");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busyCi, setBusyCi] = useState<string | null>(null);
  const [resumeTarget, setResumeTarget] = useState<StudentHistoricRow | null>(null);
  const [targetCourseId, setTargetCourseId] = useState(activeCourses[0]?.id ?? "");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (filter === "active" && !row.enrollmentActive) return false;
      if (filter === "paused" && row.enrollmentActive) return false;
      if (!q) return true;
      return (
        row.fullName.toLowerCase().includes(q) ||
        row.documentDisplay.toLowerCase().includes(q)
      );
    });
  }, [rows, filter, query]);

  async function setEnrollment(
    row: StudentHistoricRow,
    enrollmentActive: boolean,
    courseId?: string
  ) {
    setBusyCi(row.ciNormalized);
    setError(null);
    setSuccess(null);

    const res = await fetch("/api/director/students/historico", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ciNormalized: row.ciNormalized,
        enrollmentActive,
        targetCourseId: courseId,
      }),
    });

    const data = await res.json();
    setBusyCi(null);

    if (!res.ok) {
      setError(data.error ?? t("history.updateError"));
      return;
    }

    setRows((prev) =>
      prev.map((r) =>
        r.ciNormalized === row.ciNormalized ? { ...r, enrollmentActive } : r
      )
    );
    setSuccess(data.message ?? t("history.updated"));
    setResumeTarget(null);
    router.refresh();
  }

  async function pauseStudent(row: StudentHistoricRow) {
    const ok = await confirm({
      title: t("history.pauseTitle"),
      message: t("history.pauseMsg", { name: row.fullName }),
      confirmLabel: t("history.pause"),
      variant: "danger",
    });
    if (!ok) return;
    await setEnrollment(row, false);
  }

  async function confirmResume() {
    if (!resumeTarget) return;
    await setEnrollment(resumeTarget, true, targetCourseId || undefined);
  }

  const activeCount = rows.filter((r) => r.enrollmentActive).length;
  const pausedCount = rows.length - activeCount;

  return (
    <div className="space-y-6">
      <PageHeader title={t("history.title")} description={t("history.description")} />

      {error && <Alert variant="error">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <Card>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={filter === "all" ? "primary" : "secondary"}
            onClick={() => setFilter("all")}
          >
            {t("history.all", { n: rows.length })}
          </Button>
          <Button
            type="button"
            variant={filter === "active" ? "primary" : "secondary"}
            onClick={() => setFilter("active")}
          >
            {t("history.activeFilter", { n: activeCount })}
          </Button>
          <Button
            type="button"
            variant={filter === "paused" ? "primary" : "secondary"}
            onClick={() => setFilter("paused")}
          >
            {t("history.pausedFilter", { n: pausedCount })}
          </Button>
        </div>

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("history.search")}
          className="input-field mt-4 text-sm"
        />
      </Card>

      <Card>
        {!filtered.length ? (
          <p className="text-sm text-slate-500">{t("history.empty")}</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filtered.map((row) => (
              <li key={row.ciNormalized} className="py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-[var(--primary-dark)]">{row.fullName}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          row.enrollmentActive
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {row.enrollmentActive
                          ? t("history.statusActive")
                          : t("history.statusPaused")}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600">
                      {t("history.document", { doc: row.documentDisplay })}
                    </p>
                    {row.phone ? (
                      <p className="text-sm text-slate-500">
                        {t("history.phone", { phone: row.phone })}
                      </p>
                    ) : null}
                    {row.currentCourseLabel ? (
                      <p className="mt-1 text-sm text-slate-700">
                        {t("history.currentGroup", { label: row.currentCourseLabel })}
                      </p>
                    ) : (
                      <p className="mt-1 text-sm text-slate-500">{t("history.noActiveGroup")}</p>
                    )}
                    {row.history.length > 0 ? (
                      <details className="mt-2 text-sm text-slate-600">
                        <summary className="cursor-pointer font-medium text-slate-700">
                          {t("history.enrollmentHistory", {
                            n: row.history.length,
                            s: row.history.length === 1 ? "" : "s",
                          })}
                        </summary>
                        <ul className="mt-2 space-y-1 pl-1">
                          {row.history.map((h) => (
                            <li key={`${h.courseId}-${h.enrolledAt}`}>
                              {h.period} · {programGroupLabel(h.programGroup)} ·{" "}
                              {t("common.levelN", {
                                n: String(h.levelNumber).padStart(2, "0"),
                              })}{" "}
                              · {h.scheduleTime}
                              {h.courseActive ? "" : t("history.archivedSuffix")}
                            </li>
                          ))}
                        </ul>
                      </details>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {row.enrollmentActive ? (
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={busyCi === row.ciNormalized}
                        onClick={() => void pauseStudent(row)}
                      >
                        {t("history.pause")}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        disabled={busyCi === row.ciNormalized}
                        onClick={() => {
                          setResumeTarget(row);
                          setTargetCourseId(activeCourses[0]?.id ?? "");
                        }}
                      >
                        {t("history.resume")}
                      </Button>
                    )}
                    {row.history[0]?.courseId ? (
                      <Link
                        href={`/director/grupos/${row.history.find((h) => h.courseActive)?.courseId ?? row.history[0].courseId}`}
                        className="inline-flex items-center rounded-xl border border-[var(--border)] bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {t("history.viewGroup")}
                      </Link>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal
        open={Boolean(resumeTarget)}
        onClose={() => setResumeTarget(null)}
        title={t("history.resumeTitle")}
        size="md"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setResumeTarget(null)}>
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              disabled={!resumeTarget || busyCi === resumeTarget?.ciNormalized}
              onClick={() => void confirmResume()}
            >
              {t("history.resumeConfirm")}
            </Button>
          </>
        }
      >
        {resumeTarget ? (
          <div className="space-y-4 text-sm">
            <p>{t("history.resumeBody", { name: resumeTarget.fullName })}</p>
            <label className="block">
              {t("history.optionalGroup")}
              <select
                value={targetCourseId}
                onChange={(e) => setTargetCourseId(e.target.value)}
                className="input-field mt-1"
              >
                <option value="">{t("history.resumeOnly")}</option>
                {activeCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
