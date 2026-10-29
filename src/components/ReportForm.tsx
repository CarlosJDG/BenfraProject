"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ATTENDANCE_FIELDS,
  resultColor,
  type ReportEntry,
  type Student,
} from "@/lib/types";
import {
  SCORE_LIMITS,
  calculateLevelScorePercent,
  calculateResultStatus,
  clampScore,
  sumOralTest,
} from "@/lib/scoring";
import { PDF_LINKS } from "@/lib/pdf-links";
import { programGroupLabel, type ProgramGroupId } from "@/lib/program-groups";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import {
  buildDirectorReportSubmittedMessage,
  buildWhatsAppUrl,
  normalizeWhatsAppPhone,
} from "@/lib/whatsapp";
import { useConfirm } from "@/components/ConfirmProvider";
import { ReportDocumentsPanel } from "@/components/ReportDocumentsPanel";
import { TeacherDirectorNotifyBar } from "@/components/TeacherDirectorNotifyBar";
import { TeacherFeedbackView } from "@/components/TeacherFeedbackView";
import { BackLink, Button, Card } from "@/components/ui";

type CourseInfo = {
  id: string;
  level_number: number;
  schedule_time: string;
  program_group: ProgramGroupId;
  levels: { book_name: string; passing_threshold: number } | null;
};

type ReportInfo = {
  id: string;
  teacher_id?: string;
  status: "draft" | "submitted";
  level_number: number;
  schedule_time: string;
  program_group: ProgramGroupId;
  oral_test_date: string | null;
  written_test_date: string | null;
  general_observations: string | null;
  scan_storage_path?: string | null;
  scan_original_name?: string | null;
  scan_uploaded_at?: string | null;
  director_feedback?: string | null;
  director_feedback_sent_at?: string | null;
};

function emptyEntry(reportId: string, studentId: string): ReportEntry {
  return {
    report_id: reportId,
    student_id: studentId,
    attendance_01: false,
    attendance_02: false,
    attendance_03: false,
    attendance_04: false,
    attendance_05: false,
    attendance_06: false,
    attendance_07: false,
    attendance_08: false,
    attendance_09: false,
    attendance_10: false,
    attendance_11: false,
    attendance_12: false,
    class_perf_1: null,
    class_perf_2: null,
    class_perf_3: null,
    class_performance_score: null,
    final_oral_grade: null,
    final_written_grade: null,
    level_score_percent: null,
    result_status: null,
    observations: null,
  };
}

export default function ReportForm({
  courseId,
  reportId,
  directorMode = false,
  showDocumentsPanel,
}: {
  courseId?: string;
  reportId?: string;
  directorMode?: boolean;
  /** En director: documentos viven en la pestaña «Documentos PDF». */
  showDocumentsPanel?: boolean;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const supabase = createClient();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [course, setCourse] = useState<CourseInfo | null>(null);
  const [report, setReport] = useState<ReportInfo | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [entries, setEntries] = useState<Record<string, ReportEntry>>({});
  const [oralDate, setOralDate] = useState("");
  const [writtenDate, setWrittenDate] = useState("");
  const [observations, setObservations] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [teacherName, setTeacherName] = useState("");
  const [directorContact, setDirectorContact] = useState<{
    fullName: string;
    phone: string | null;
  } | null>(null);

  const readOnly = !directorMode && report?.status === "submitted";
  const documentsVisible = showDocumentsPanel ?? !directorMode;

  const sortedStudents = useMemo(
    () => [...students].sort((a, b) => a.row_number - b.row_number || a.full_name.localeCompare(b.full_name)),
    [students]
  );

  useEffect(() => {
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login/profesor");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .single();
      setTeacherName(profile?.full_name ?? "");

      let currentReportId = reportId;
      let currentCourseId = courseId;

      if (reportId) {
        const { data: rep } = await supabase
          .from("reports")
          .select("*")
          .eq("id", reportId)
          .single();
        if (!rep) {
          setError("Informe no encontrado.");
          setLoading(false);
          return;
        }
        setReport(rep);
        setOralDate(rep.oral_test_date ?? "");
        setWrittenDate(rep.written_test_date ?? "");
        setObservations(rep.general_observations ?? "");
        currentCourseId = rep.course_id;
        currentReportId = rep.id;

        if (directorMode && rep.teacher_id) {
          const { data: teacherProfile } = await supabase
            .from("profiles")
            .select("full_name")
            .eq("id", rep.teacher_id)
            .single();
          if (teacherProfile?.full_name) {
            setTeacherName(teacherProfile.full_name);
          }
        }

        const { data: existingEntries } = await supabase
          .from("report_entries")
          .select("*")
          .eq("report_id", reportId);

        const map: Record<string, ReportEntry> = {};
        existingEntries?.forEach((e) => {
          map[e.student_id] = e as ReportEntry;
        });
        setEntries(map);
      }

      if (!currentCourseId) {
        setError("Curso no especificado.");
        setLoading(false);
        return;
      }

      const { data: courseData } = await supabase
        .from("courses")
        .select("*, levels(book_name, passing_threshold)")
        .eq("id", currentCourseId)
        .single();

      if (!courseData) {
        setError("Grupo no encontrado.");
        setLoading(false);
        return;
      }

      if (!directorMode) {
        if (courseData.teacher_id !== user.id) {
          setError("Este informe no pertenece a uno de tus grupos.");
          setLoading(false);
          return;
        }
        if (!courseData.is_active && !reportId) {
          setError(t("report.inactiveGroup"));
          setLoading(false);
          return;
        }
      }

      setCourse(courseData as CourseInfo);

      const { data: studentList } = await supabase
        .from("students")
        .select("*")
        .eq("course_id", currentCourseId)
        .order("row_number");

      setStudents(studentList ?? []);

      if (!reportId) {
        if (!studentList?.length) {
          setError(
            "Este grupo no tiene alumnos registrados. El director debe agregarlos en Grupos y alumnos."
          );
          setLoading(false);
          return;
        }

        const { data: existingDraft } = await supabase
          .from("reports")
          .select("id")
          .eq("course_id", currentCourseId)
          .eq("teacher_id", user.id)
          .eq("status", "draft")
          .maybeSingle();

        if (existingDraft) {
          router.replace(`/profesor/informe/${existingDraft.id}`);
          return;
        }

        const { data: newReport, error: createError } = await supabase
          .from("reports")
          .insert({
            course_id: currentCourseId,
            teacher_id: user.id,
            level_number: courseData.level_number,
            schedule_time: courseData.schedule_time,
            program_group: courseData.program_group,
            status: "draft",
          })
          .select()
          .single();

        if (createError || !newReport) {
          setError(createError?.message ?? "No se pudo crear el informe.");
          setLoading(false);
          return;
        }

        const entryRows = studentList.map((s) => ({
          report_id: newReport.id,
          student_id: s.id,
        }));
        await supabase.from("report_entries").insert(entryRows);

        setReport(newReport);
        router.replace(`/profesor/informe/${newReport.id}`);
      }

      setLoading(false);
    }
    load();
  }, [courseId, reportId, router, supabase]);

  useEffect(() => {
    if (directorMode || report?.status !== "submitted") return;
    async function loadDirector() {
      const { data: directors } = await supabase
        .from("profiles")
        .select("full_name, phone_whatsapp")
        .eq("role", "director")
        .limit(1);
      const director = directors?.[0];
      if (director) {
        setDirectorContact({
          fullName: director.full_name ?? "Director",
          phone: director.phone_whatsapp ?? null,
        });
      }
    }
    void loadDirector();
  }, [directorMode, report?.status, supabase]);

  function updateEntry(studentId: string, patch: Partial<ReportEntry>) {
    if (readOnly || !report) return;
    const threshold = course?.levels?.passing_threshold ?? 70;

    setEntries((prev) => {
      const current: ReportEntry = {
        ...(prev[studentId] ?? emptyEntry(report.id, studentId)),
        ...patch,
      };

      const oralSum = sumOralTest(
        current.class_perf_1,
        current.class_perf_2,
        current.class_perf_3
      );
      if (oralSum !== null) {
        current.final_oral_grade = oralSum;
      }

      const levelScore = calculateLevelScorePercent(
        current.class_performance_score,
        current.final_oral_grade,
        current.final_written_grade
      );
      current.level_score_percent = levelScore;
      current.result_status = calculateResultStatus(levelScore, threshold);

      return { ...prev, [studentId]: current };
    });
  }

  async function persistEntries(showAlert = true) {
    if (!report || readOnly) return false;
    setSaving(true);
    setError(null);

    const { error: reportError } = await supabase
      .from("reports")
      .update({
        oral_test_date: oralDate || null,
        written_test_date: writtenDate || null,
        general_observations: observations || null,
      })
      .eq("id", report.id);

    if (reportError) {
      setError(reportError.message);
      setSaving(false);
      return false;
    }

    for (const student of students) {
      const entry = entries[student.id] ?? emptyEntry(report.id, student.id);
      const oralSum = sumOralTest(
        entry.class_perf_1,
        entry.class_perf_2,
        entry.class_perf_3
      );
      const { id: _id, ...entryFields } = {
        ...entry,
        final_oral_grade: oralSum,
      };
      const payload = { ...entryFields, report_id: report.id, student_id: student.id };

      const { data: existing } = await supabase
        .from("report_entries")
        .select("id")
        .eq("report_id", report.id)
        .eq("student_id", student.id)
        .maybeSingle();

      const { error: entryError } = existing
        ? await supabase.from("report_entries").update(payload).eq("id", existing.id)
        : await supabase.from("report_entries").insert(payload);

      if (entryError) {
        setError(entryError.message);
        setSaving(false);
        return false;
      }
    }

    // Recargar entradas con scores calculados por la base de datos
    const { data: refreshed } = await supabase
      .from("report_entries")
      .select("*")
      .eq("report_id", report.id);

    if (refreshed) {
      const map: Record<string, ReportEntry> = {};
      refreshed.forEach((e) => {
        map[e.student_id] = e as ReportEntry;
      });
      setEntries(map);
    }

    if (report.status === "submitted") {
      void fetch(`/api/reports/${report.id}/sync-record`, { method: "POST" }).catch(() => {});
    }

    setSaving(false);
    if (showAlert) alert(directorMode ? "Cambios guardados." : "Borrador guardado.");
    return true;
  }

  async function updateReportPdf() {
    if (!report || readOnly) return;
    const ok = await persistEntries(false);
    if (ok) {
      window.open(PDF_LINKS.report(report.id), "_blank", "noopener,noreferrer");
    }
  }

  async function submitReport() {
    if (!report || readOnly) return;
    const confirmed = await confirm({
      title: t("report.submitTitle"),
      message: t("report.submitMsg"),
      confirmLabel: t("report.submitConfirm"),
    });
    if (!confirmed) return;

    setSaving(true);
    const ok = await persistEntries(false);
    if (!ok) return;

    const { error: submitError } = await supabase
      .from("reports")
      .update({ status: "submitted", submitted_at: new Date().toISOString() })
      .eq("id", report.id);

    if (submitError) {
      setError(submitError.message);
      setSaving(false);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: directors } = await supabase
      .from("profiles")
      .select("full_name, phone_whatsapp")
      .eq("role", "director")
      .limit(1);

    const director = directors?.[0];
    const directorPhone = normalizeWhatsAppPhone(director?.phone_whatsapp);
    if (directorPhone && director?.phone_whatsapp) {
      const groupLabel = programGroupLabel(
        course?.program_group ?? report?.program_group ?? "english_for_teens_and_adults"
      );
      const { data: teacherProfile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", report.teacher_id ?? user?.id ?? "")
        .single();

      const message = buildDirectorReportSubmittedMessage({
        directorName: director.full_name.split(" ")[0] ?? "Director",
        teacherName: teacherProfile?.full_name ?? "Profesor",
        groupLabel,
        levelNumber: report.level_number,
        scheduleTime: report.schedule_time,
      });

      window.open(
        buildWhatsAppUrl(director.phone_whatsapp, message),
        "_blank",
        "noopener,noreferrer"
      );
    }

    void fetch(`/api/reports/${report.id}/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "director_report_submitted" }),
    }).catch(() => {
      /* WhatsApp sigue siendo el canal principal si el correo no está configurado */
    });

    void fetch(`/api/reports/${report.id}/sync-record`, {
      method: "POST",
    }).catch(() => {
      /* El portal también mezcla informes enviados; esto refuerza el récord histórico */
    });

    setSaving(false);
    router.push("/profesor");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-slate-500">
        {t("report.loading")}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <p className="text-red-600">{error}</p>
        <BackLink href="/profesor" label={t("report.backPanel")} />
      </div>
    );
  }

  const threshold = course?.levels?.passing_threshold ?? 70;
  const groupLabel = programGroupLabel(
    course?.program_group ?? report?.program_group
  );

  return (
    <div className="pb-8">
      {!directorMode && (
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <BackLink
          href="/profesor"
          label={t("report.teacherPanel")}
        />
          {readOnly && (
            <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
              {t("report.submittedReadonly")}
            </span>
          )}
        </div>
      )}

        {!directorMode &&
          report?.director_feedback_sent_at &&
          report.director_feedback?.trim() && (
            <TeacherFeedbackView
              feedback={report.director_feedback}
              sentAt={report.director_feedback_sent_at}
            />
          )}

        <Card className="mb-4">
          <p className="tagline text-center text-xl">{t("brand.tagline")}</p>
          <h2 className="mt-2 text-center text-lg font-bold text-[var(--primary)]">
            STUDENT&apos;S LEVEL REPORT
          </h2>
          <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <span className="text-slate-500">GRUPO:</span>{" "}
              <strong className="text-[var(--primary)]">{groupLabel}</strong>
            </div>
            <div>
              <span className="text-slate-500">LEVEL:</span>{" "}
              <strong>{String(course?.level_number ?? report?.level_number ?? "").padStart(2, "0")}</strong>
            </div>
            <div>
              <span className="text-slate-500">TIME:</span>{" "}
              <strong>{course?.schedule_time ?? report?.schedule_time}</strong>
            </div>
            <div>
              <span className="text-slate-500">TEACHER:</span>{" "}
              <strong>{teacherName}</strong>
            </div>
          </div>
          <p className="mt-2 text-center text-xs text-slate-500">
            {t("report.studentsLoaded", { n: students.length })}
          </p>
          <div className="mt-3 flex justify-center">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              {t("report.passingMin", { n: threshold })}
            </span>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-sm">
              ORAL TEST DATE
              <input
                type="date"
                disabled={readOnly}
                value={oralDate}
                onChange={(e) => setOralDate(e.target.value)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 disabled:bg-slate-100"
              />
            </label>
            <label className="text-sm">
              WRITTEN TEST DATE
              <input
                type="date"
                disabled={readOnly}
                value={writtenDate}
                onChange={(e) => setWrittenDate(e.target.value)}
                className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 disabled:bg-slate-100"
              />
            </label>
          </div>
        </Card>

        {course && documentsVisible && (
          <ReportDocumentsPanel
            reportId={report?.id}
            courseId={course.id}
            directorMode={directorMode}
            canUpload={directorMode || report?.status === "draft"}
            initialScan={{
              name: report?.scan_original_name ?? null,
              uploadedAt: report?.scan_uploaded_at ?? null,
            }}
            backBasePath={directorMode ? "director" : "profesor"}
          />
        )}

        {!directorMode && report?.status === "submitted" && report.id && directorContact ? (
          <TeacherDirectorNotifyBar
            reportId={report.id}
            reportSubmitted
            directorPhone={directorContact.phone}
            directorName={directorContact.fullName.split(/\s+/)[0] ?? "Director"}
            teacherName={teacherName}
            groupLabel={groupLabel}
            levelNumber={report.level_number}
            scheduleTime={report.schedule_time}
          />
        ) : null}

        <div className="table-scroll rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-[900px] text-xs">
            <thead>
              <tr className="bg-slate-800 text-white">
                <th className="px-1 py-2" rowSpan={2}>
                  Nº
                </th>
                <th className="px-1 py-2" rowSpan={2}>
                  C.I.
                </th>
                <th className="px-2 py-2" rowSpan={2}>
                  STUDENT&apos;S NAME
                </th>
                <th className="px-1 py-1" colSpan={12}>
                  ATTENDANCE CONTROL
                </th>
                <th className="px-1 py-1" colSpan={3}>
                  ORAL TEST
                </th>
                <th className="px-1 py-2" rowSpan={2}>
                  CLASS (10)
                </th>
                <th className="px-1 py-2" rowSpan={2}>
                  ORAL (90)
                </th>
                <th className="px-1 py-2" rowSpan={2}>
                  WRITTEN (100)
                </th>
                <th className="px-1 py-2" rowSpan={2}>
                  LEVEL %
                </th>
                <th className="px-1 py-2" rowSpan={2}>
                  {t("report.statusCol")}
                </th>
              </tr>
              <tr className="bg-slate-700 text-white">
                {Array.from({ length: 12 }, (_, i) => (
                  <th key={i} className="px-0.5 py-1">
                    {String(i + 1).padStart(2, "0")}
                  </th>
                ))}
                <th className="px-0.5 py-1">1</th>
                <th className="px-0.5 py-1">2</th>
                <th className="px-0.5 py-1">3</th>
              </tr>
            </thead>
            <tbody>
              {sortedStudents.map((student, index) => {
                const entry =
                  entries[student.id] ??
                  emptyEntry(report!.id, student.id);
                const displayNumber = index + 1;
                return (
                  <tr key={student.id} className="border-t border-slate-100">
                    <td className="px-1 py-1 text-center">{displayNumber}</td>
                    <td className="px-1 py-1">{student.ci ?? "—"}</td>
                    <td className="px-2 py-1 font-medium">{student.full_name}</td>
                    {ATTENDANCE_FIELDS.map((field) => (
                      <td key={field} className="px-0.5 py-1 text-center">
                        <input
                          type="checkbox"
                          disabled={readOnly}
                          checked={entry[field]}
                          onChange={(e) =>
                            updateEntry(student.id, { [field]: e.target.checked })
                          }
                          className="h-4 w-4"
                        />
                      </td>
                    ))}
                    {(["class_perf_1", "class_perf_2", "class_perf_3"] as const).map(
                      (field) => (
                        <td key={field} className="px-0.5 py-1">
                          <input
                            type="number"
                            min={0}
                            max={SCORE_LIMITS.oralTestPart}
                            disabled={readOnly}
                            value={entry[field] ?? ""}
                            onChange={(e) =>
                              updateEntry(student.id, {
                                [field]: e.target.value
                                  ? clampScore(
                                      Number(e.target.value),
                                      SCORE_LIMITS.oralTestPart
                                    )
                                  : null,
                              })
                            }
                            className="w-12 rounded border px-1 py-0.5 text-center disabled:bg-slate-100"
                          />
                        </td>
                      )
                    )}
                    <td className="px-0.5 py-1">
                      <input
                        type="number"
                        min={0}
                        max={SCORE_LIMITS.classScore}
                        disabled={readOnly}
                        value={entry.class_performance_score ?? ""}
                        onChange={(e) =>
                          updateEntry(student.id, {
                            class_performance_score: e.target.value
                              ? clampScore(
                                  Number(e.target.value),
                                  SCORE_LIMITS.classScore
                                )
                              : null,
                          })
                        }
                        className="w-14 rounded border px-1 py-0.5 text-center disabled:bg-slate-100"
                      />
                    </td>
                    <td className="px-0.5 py-1 text-center font-semibold text-slate-700">
                      {sumOralTest(
                        entry.class_perf_1,
                        entry.class_perf_2,
                        entry.class_perf_3
                      ) ?? "—"}
                    </td>
                    <td className="px-0.5 py-1">
                      <input
                        type="number"
                        min={0}
                        max={SCORE_LIMITS.written}
                        disabled={readOnly}
                        value={entry.final_written_grade ?? ""}
                        onChange={(e) =>
                          updateEntry(student.id, {
                            final_written_grade: e.target.value
                              ? clampScore(Number(e.target.value), SCORE_LIMITS.written)
                              : null,
                          })
                        }
                        className="w-14 rounded border px-1 py-0.5 text-center disabled:bg-slate-100"
                      />
                    </td>
                    <td className="px-1 py-1 text-center font-semibold">
                      {entry.level_score_percent != null
                        ? `${entry.level_score_percent}%`
                        : "—"}
                    </td>
                    <td className="px-1 py-1 text-center">
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${resultColor(entry.result_status)}`}
                      >
                        {entry.result_status === "aprobado"
                          ? t("status.approved")
                          : entry.result_status === "en_riesgo"
                            ? t("status.atRisk")
                            : entry.result_status === "reprobado"
                              ? t("status.failed")
                              : "—"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {students.length > 0 && (
            <p className="border-t border-slate-100 px-3 py-2 text-xs text-slate-500">
              {t("report.scoringHint")}
            </p>
          )}
        </div>

        {!students.length && (
          <Card className="mt-4">
            <p className="text-sm text-slate-500">{t("report.noStudents")}</p>
          </Card>
        )}

        <Card className="mt-4">
          <label className="block text-sm font-semibold text-slate-700">
            OBSERVATIONS
          </label>
          <textarea
            disabled={readOnly}
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
            rows={3}
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
            placeholder={t("report.observationsPlaceholder")}
          />
        </Card>

        {!readOnly && students.length > 0 && (
          <div className="sticky bottom-0 z-20 mt-6 flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white/95 p-4 shadow-[0_-4px_24px_rgb(15_36_64_/_0.08)] backdrop-blur-sm">
            <Button
              variant="primary"
              className="min-w-[9rem] flex-1"
              disabled={saving}
              onClick={() => persistEntries(true)}
            >
              {saving
                ? t("common.saving")
                : directorMode
                  ? t("report.saveChanges")
                  : t("report.saveDraft")}
            </Button>
            {directorMode ? (
              <Button
                variant="accent"
                className="min-w-[9rem] flex-1"
                disabled={saving}
                onClick={updateReportPdf}
              >
                {saving ? t("report.updating") : t("report.updateReport")}
              </Button>
            ) : (
              <Button
                variant="danger"
                className="min-w-[9rem] flex-1"
                disabled={saving}
                onClick={submitReport}
              >
                {t("report.submit")}
              </Button>
            )}
          </div>
        )}
    </div>
  );
}
