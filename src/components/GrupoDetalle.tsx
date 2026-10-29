"use client";

import Link from "next/link";
import { PDF_LINKS } from "@/lib/pdf-links";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useConfirm } from "@/components/ConfirmProvider";
import { PROGRAM_GROUPS, programGroupLabel, type ProgramGroupId } from "@/lib/program-groups";
import {
  certificationDisplayLevel,
  levelsForProgramGroup,
} from "@/lib/advanced-levels";
import { friendlyDbError } from "@/lib/db-errors";
import { isValidDocumentId, normalizeDocumentId } from "@/lib/identity";
import { composeFullName, parseFullNameParts } from "@/lib/person-name";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { BackLink, Button, Card } from "@/components/ui";
import {
  IMPORT_TEMPLATES,
  mapStudentRows,
  SpreadsheetImportButton,
} from "@/components/SpreadsheetImportButton";

type Student = {
  id: string;
  row_number: number;
  ci: string | null;
  full_name: string;
  first_names?: string | null;
  paternal_surname?: string | null;
  maternal_surname?: string | null;
  phone_whatsapp?: string | null;
};

type Teacher = { id: string; full_name: string };
type Level = { level_number: number; book_name: string; units_range?: string };
type CourseOption = { id: string; label: string };

export default function GrupoDetalle({
  course,
  students: initialStudents,
  teacherName,
  bookName,
  unitsRange,
  teachers,
  levels,
  otherCourses,
  portalAccessByCi,
}: {
  course: {
    id: string;
    teacher_id: string;
    level_number: number;
    schedule_time: string;
    program_group: string;
    is_active: boolean;
    academic_period: string;
  };
  students: Student[];
  teacherName: string;
  bookName: string;
  unitsRange: string;
  teachers: Teacher[];
  levels: Level[];
  otherCourses: CourseOption[];
  portalAccessByCi: Record<string, boolean>;
}) {
  const router = useRouter();
  const supabase = createClient();
  const confirm = useConfirm();
  const { t } = useLanguage();
  const [students, setStudents] = useState(initialStudents);
  const [portalAccess, setPortalAccess] = useState(portalAccessByCi);
  const [savedPortalAccess, setSavedPortalAccess] = useState(portalAccessByCi);
  const [savingPortalAccess, setSavingPortalAccess] = useState(false);
  const [ci, setCi] = useState("");
  const [phoneWhatsapp, setPhoneWhatsapp] = useState("");
  const [firstNames, setFirstNames] = useState("");
  const [paternalSurname, setPaternalSurname] = useState("");
  const [maternalSurname, setMaternalSurname] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCi, setEditCi] = useState("");
  const [editFirstNames, setEditFirstNames] = useState("");
  const [editPaternalSurname, setEditPaternalSurname] = useState("");
  const [editMaternalSurname, setEditMaternalSurname] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [units, setUnits] = useState(unitsRange);
  const [book, setBook] = useState(bookName);
  const [savingLevel, setSavingLevel] = useState(false);
  const [savingCourse, setSavingCourse] = useState(false);
  const [moveTarget, setMoveTarget] = useState<Record<string, string>>({});

  useEffect(() => {
    setStudents(initialStudents);
  }, [initialStudents]);

  const [editTeacherId, setEditTeacherId] = useState(course.teacher_id);
  const [editProgramGroup, setEditProgramGroup] = useState<ProgramGroupId>(
    course.program_group as ProgramGroupId
  );
  const [editLevelNumber, setEditLevelNumber] = useState(course.level_number);
  const [editSchedule, setEditSchedule] = useState(course.schedule_time);

  const availableLevels = useMemo(
    () => levelsForProgramGroup(levels, editProgramGroup),
    [levels, editProgramGroup]
  );

  useEffect(() => {
    if (!availableLevels.length) return;
    if (!availableLevels.some((l) => l.level_number === editLevelNumber)) {
      const next = availableLevels[0].level_number;
      setEditLevelNumber(next);
      applyLevelDefaults(next);
    }
  }, [availableLevels, editLevelNumber]);

  function applyLevelDefaults(levelNumber: number) {
    const level = levels.find((l) => l.level_number === levelNumber);
    if (!level) return;
    setBook(level.book_name);
    setUnits(level.units_range ?? "");
  }

  function handleLevelChange(levelNumber: number) {
    setEditLevelNumber(levelNumber);
    applyLevelDefaults(levelNumber);
  }

  async function addStudent(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!ci.trim()) {
      setError(t("group.docRequired"));
      setLoading(false);
      return;
    }

    if (!isValidDocumentId(ci)) {
      setError(t("group.invalidDoc"));
      setLoading(false);
      return;
    }

    if (!firstNames.trim() || !paternalSurname.trim()) {
      setError(t("group.completeName"));
      setLoading(false);
      return;
    }

    const res = await fetch("/api/director/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId: course.id,
        ci: ci.trim(),
        firstNames: firstNames.trim(),
        paternalSurname: paternalSurname.trim(),
        maternalSurname: maternalSurname.trim(),
        phoneWhatsapp: phoneWhatsapp.trim(),
      }),
    });

    const result = await res.json();

    if (!res.ok) {
      setError(friendlyDbError(result.error ?? t("group.addError")));
      setLoading(false);
      return;
    }

    const data = result.student;
    if (!data) {
      setError(t("group.addError"));
      setLoading(false);
      return;
    }

    if (result.warning) {
      setError(result.warning);
    }

    if (Array.isArray(result.students)) {
      setStudents(result.students);
    } else if (data) {
      setStudents((prev) => [...prev, data]);
    }
    if (data.ci) {
      const key = portalKey(data.ci);
      setPortalAccess((prev) => ({ ...prev, [key]: true }));
      setSavedPortalAccess((prev) => ({ ...prev, [key]: true }));
    }
    setCi("");
    setPhoneWhatsapp("");
    setFirstNames("");
    setPaternalSurname("");
    setMaternalSurname("");
    setLoading(false);
    router.refresh();
  }

  function startEdit(s: Student) {
    setEditingId(s.id);
    setEditCi(s.ci ?? "");
    const parts =
      s.first_names || s.paternal_surname
        ? {
            firstNames: s.first_names ?? "",
            paternalSurname: s.paternal_surname ?? "",
            maternalSurname: s.maternal_surname ?? "",
          }
        : parseFullNameParts(s.full_name);
    setEditFirstNames(parts.firstNames);
    setEditPaternalSurname(parts.paternalSurname);
    setEditMaternalSurname(parts.maternalSurname);
    setEditPhone(s.phone_whatsapp ?? "");
    setError(null);
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;
    setLoading(true);
    setError(null);

    if (!isValidDocumentId(editCi)) {
      setError(t("group.invalidDoc"));
      setLoading(false);
      return;
    }

    if (!editFirstNames.trim() || !editPaternalSurname.trim()) {
      setError(t("group.completeName"));
      setLoading(false);
      return;
    }

    const res = await fetch("/api/director/students", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId: editingId,
        ci: editCi.trim(),
        firstNames: editFirstNames.trim(),
        paternalSurname: editPaternalSurname.trim(),
        maternalSurname: editMaternalSurname.trim(),
        phoneWhatsapp: editPhone.trim(),
      }),
    });
    const result = await res.json();
    if (!res.ok) {
      setError(friendlyDbError(result.error ?? t("group.saveError")));
      setLoading(false);
      return;
    }

    setStudents((prev) =>
      prev.map((s) => (s.id === editingId ? { ...s, ...result.student } : s))
    );
    setEditingId(null);
    setLoading(false);
    router.refresh();
  }

  function portalKey(ci: string) {
    return normalizeDocumentId(ci);
  }

  const portalAccessDirty = students.some((student) => {
    if (!student.ci) return false;
    const key = portalKey(student.ci);
    return portalAccess[key] !== savedPortalAccess[key];
  });

  async function togglePortalAccess(student: Student) {
    if (!student.ci) {
      setError(t("group.portalDocRequired"));
      return;
    }
    const key = portalKey(student.ci);
    const currentlyEnabled = portalAccess[key] !== false;
    const next = !currentlyEnabled;

    setPortalAccess((prev) => ({ ...prev, [key]: next }));
    setError(null);
  }

  async function savePortalAccess() {
    const updates = students
      .filter((student) => student.ci)
      .map((student) => {
        const key = portalKey(student.ci!);
        return {
          studentId: student.id,
          portalAccessEnabled: portalAccess[key] !== false,
          saved: savedPortalAccess[key] !== false,
        };
      })
      .filter((item) => item.portalAccessEnabled !== item.saved)
      .map(({ studentId, portalAccessEnabled }) => ({ studentId, portalAccessEnabled }));

    if (!updates.length) return;

    setSavingPortalAccess(true);
    setError(null);

    const res = await fetch("/api/director/students", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ portalAccessBatch: updates }),
    });
    const result = await res.json();
    if (!res.ok) {
      setError(friendlyDbError(result.error ?? t("group.portalSaveError")));
      setSavingPortalAccess(false);
      return;
    }

    setSavedPortalAccess({ ...portalAccess });
    setSavingPortalAccess(false);
    router.refresh();
  }

  async function moveStudent(studentId: string) {
    const targetCourseId = moveTarget[studentId];
    if (!targetCourseId) {
      setError(t("group.selectTarget"));
      return;
    }

    const ok = await confirm({
      title: t("group.moveTitle"),
      message:
        t("group.moveMsg"),
      confirmLabel: t("common.move"),
    });
    if (!ok) return;

    setLoading(true);
    const res = await fetch("/api/director/students/transfer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId, targetCourseId }),
    });
    const result = await res.json();
    if (!res.ok) {
      setError(friendlyDbError(result.error ?? t("group.moveError")));
      setLoading(false);
      return;
    }

    setStudents((prev) => prev.filter((s) => s.id !== studentId));
    setLoading(false);
    router.refresh();
  }

  async function removeStudent(id: string) {
    const ok = await confirm({
      title: t("group.removeTitle"),
      message: t("group.removeMsg"),
      confirmLabel: t("common.delete"),
      variant: "danger",
    });
    if (!ok) return;

    const res = await fetch("/api/director/students", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId: id, courseId: course.id }),
    });
    const result = await res.json();
    if (!res.ok) {
      setError(friendlyDbError(result.error ?? t("group.removeError")));
      return;
    }
    setStudents(result.students ?? []);
    setEditingId(null);
    router.refresh();
  }

  async function saveLevelInfo(e: React.FormEvent) {
    e.preventDefault();
    setSavingLevel(true);
    setError(null);

    const { error: updError } = await supabase
      .from("levels")
      .update({
        book_name: book.trim(),
        units_range: units.trim(),
      })
      .eq("level_number", editLevelNumber);

    if (updError) {
      setError(
        friendlyDbError(
          updError.message +
            t("group.migrationHint")
        )
      );
      setSavingLevel(false);
      return;
    }
    setSavingLevel(false);
    router.refresh();
  }

  async function saveCourseInfo(e: React.FormEvent) {
    e.preventDefault();
    setSavingCourse(true);
    setError(null);

    const res = await fetch(`/api/director/courses/${course.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        teacherId: editTeacherId,
        levelNumber: editLevelNumber,
        scheduleTime: editSchedule,
        programGroup: editProgramGroup,
      }),
    });
    const result = await res.json();
    if (!res.ok) {
      setError(friendlyDbError(result.error ?? t("group.updateError")));
      setSavingCourse(false);
      return;
    }

    setSavingCourse(false);
    router.refresh();
  }

  async function toggleActive() {
    const newActive = !course.is_active;
    const ok = await confirm({
      title: newActive ? t("group.reactivateTitle") : t("group.archiveTitle"),
      message: newActive
        ? t("group.reactivateMsg")
        : t("group.archiveMsg"),
      confirmLabel: newActive ? t("group.reactivateConfirm") : t("group.archiveConfirm"),
      variant: newActive ? "default" : "danger",
    });
    if (!ok) return;

    const res = await fetch(`/api/director/courses/${course.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: newActive }),
    });
    const result = await res.json();
    if (!res.ok) {
      setError(friendlyDbError(result.error ?? t("group.updateStatusError")));
      return;
    }
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <BackLink href="/director" label={t("group.backPanel")} />

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-[var(--primary)]">
              {t("group.badge", { label: programGroupLabel(course.program_group) })}
            </p>
            <h2 className="mt-1 text-xl font-bold text-[var(--primary-dark)]">
              {t("common.levelN", { n: String(course.level_number).padStart(2, "0") })}
            </h2>
            <p className="text-sm font-medium text-slate-600">{book}</p>
            <p className="mt-2 text-sm text-slate-600">🕐 {course.schedule_time}</p>
            <p className="text-sm text-slate-600">👤 {t("group.teacherLine", { name: teacherName })}</p>
            <p className="text-sm text-slate-500">{t("group.periodLine", { period: course.academic_period })}</p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              course.is_active
                ? "bg-green-100 text-green-800"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            {course.is_active ? t("common.active") : t("common.archived")}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={PDF_LINKS.template(course.id)} download>
            <Button type="button" variant="secondary">
              {t("group.downloadTemplate")}
            </Button>
          </a>
          <Button
            variant={course.is_active ? "secondary" : "primary"}
            onClick={toggleActive}
          >
            {course.is_active ? t("group.archive") : t("group.reactivate")}
          </Button>
        </div>
      </Card>

      <Card>
        <h3 className="mb-1 font-semibold text-[var(--primary-dark)]">
          {t("group.editTitle")}
        </h3>
        <p className="mb-4 text-sm text-slate-500">
          {t("group.editHint")}
        </p>
        <form onSubmit={saveCourseInfo} className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm sm:col-span-2">
            {t("group.assignedTeacher")}
            <select
              required
              value={editTeacherId}
              onChange={(e) => setEditTeacherId(e.target.value)}
              className="input-field mt-1 text-sm"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            {t("common.program")}
            <select
              value={editProgramGroup}
              onChange={(e) => setEditProgramGroup(e.target.value as ProgramGroupId)}
              className="input-field mt-1 text-sm"
            >
              {PROGRAM_GROUPS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            {t("table.level")}
            <select
              value={editLevelNumber}
              onChange={(e) => handleLevelChange(Number(e.target.value))}
              className="input-field mt-1 text-sm"
            >
              {availableLevels.map((l) => (
                <option key={l.level_number} value={l.level_number}>
                  {t("common.levelN", { n: String(certificationDisplayLevel(l.level_number)).padStart(2, "0") })}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm sm:col-span-2">
            {t("common.schedule")}
            <input
              required
              value={editSchedule}
              onChange={(e) => setEditSchedule(e.target.value)}
              className="input-field mt-1 text-sm"
            />
          </label>
          <Button type="submit" disabled={savingCourse} className="sm:col-span-2">
            {savingCourse ? t("common.saving") : t("group.saveCourse")}
          </Button>
        </form>
      </Card>

      <Card>
        <h3 className="mb-1 font-semibold text-[var(--primary-dark)]">
          {t("group.bookUnitsTitle")}
        </h3>
        <p className="mb-4 text-sm text-slate-500">
          {t("group.bookUnitsHint", { n: String(editLevelNumber).padStart(2, "0") })}
        </p>
        <form onSubmit={saveLevelInfo} className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm sm:col-span-2">
            {t("common.book")}
            <input
              required
              value={book}
              onChange={(e) => setBook(e.target.value)}
              className="input-field mt-1 text-sm"
            />
          </label>
          <label className="block text-sm sm:col-span-2">
            {t("group.studyUnits")}
            <input
              required
              value={units}
              onChange={(e) => setUnits(e.target.value)}
              placeholder="1-2-3-4"
              className="input-field mt-1 text-sm"
            />
          </label>
          <Button type="submit" disabled={savingLevel} className="sm:col-span-2">
            {savingLevel ? t("common.saving") : t("group.saveBookUnits")}
          </Button>
        </form>
      </Card>

      <Card>
        <h3 className="mb-1 font-semibold text-[var(--primary-dark)]">
          {t("group.studentsBase", { n: students.length })}
        </h3>
        <p className="mb-4 text-sm text-slate-500">
          {t("group.studentsHint")}
        </p>

        {students.length > 0 && (
          <div className="mb-4 table-scroll rounded-lg border border-slate-200">
            <table className="text-sm">
              <thead className="bg-slate-100 text-left">
                <tr>
                  <th className="px-3 py-2">{t("table.number")}</th>
                  <th className="px-3 py-2">{t("common.document")}</th>
                  <th className="px-3 py-2">{t("table.phone")}</th>
                  <th className="px-3 py-2">{t("common.name")}</th>
                  <th className="px-3 py-2">{t("student.portal")}</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) =>
                  editingId === s.id ? (
                    <tr key={s.id} className="border-t border-slate-100 bg-amber-50/50">
                      <td className="px-3 py-2">{s.row_number}</td>
                      <td className="px-3 py-2" colSpan={4}>
                        <form onSubmit={saveEdit} className="grid gap-2 sm:grid-cols-2">
                          <input
                            required
                            value={editCi}
                            onChange={(e) => setEditCi(e.target.value.toUpperCase())}
                            className="input-field text-sm"
                            placeholder={t("common.document")}
                          />
                          <input
                            type="tel"
                            value={editPhone}
                            onChange={(e) => setEditPhone(e.target.value)}
                            className="input-field text-sm"
                            placeholder={t("common.phoneShort")}
                          />
                          <input
                            required
                            value={editFirstNames}
                            onChange={(e) => setEditFirstNames(e.target.value)}
                            className="input-field text-sm sm:col-span-2"
                            placeholder={t("common.firstNames")}
                          />
                          <input
                            required
                            value={editPaternalSurname}
                            onChange={(e) => setEditPaternalSurname(e.target.value)}
                            className="input-field text-sm"
                            placeholder={t("common.paternalSurname")}
                          />
                          <input
                            value={editMaternalSurname}
                            onChange={(e) => setEditMaternalSurname(e.target.value)}
                            className="input-field text-sm"
                            placeholder={t("common.maternalSurname")}
                          />
                          <div className="flex gap-2 sm:col-span-2">
                            <Button type="submit" disabled={loading}>
                              {t("common.save")}
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              onClick={() => setEditingId(null)}
                            >
                              {t("common.cancel")}
                            </Button>
                          </div>
                        </form>
                      </td>
                      <td />
                    </tr>
                  ) : (
                    <tr key={s.id} className="border-t border-slate-100">
                      <td className="px-3 py-2">{s.row_number}</td>
                      <td className="px-3 py-2">{s.ci ?? "—"}</td>
                      <td className="px-3 py-2">{s.phone_whatsapp ?? "—"}</td>
                      <td className="px-3 py-2">{s.full_name}</td>
                      <td className="px-3 py-2">
                        {s.ci ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                              portalAccess[portalKey(s.ci)] !== false
                                ? "bg-green-100 text-green-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {portalAccess[portalKey(s.ci)] !== false
                              ? t("common.enabled")
                              : t("common.blocked")}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <div className="flex flex-col items-end gap-2">
                          <div className="whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => startEdit(s)}
                              className="mr-2 text-xs font-semibold text-[var(--primary)] hover:underline"
                            >
                              {t("common.edit")}
                            </button>
                            <button
                              type="button"
                              onClick={() => togglePortalAccess(s)}
                              className="mr-2 text-xs font-semibold text-amber-700 hover:underline"
                            >
                              {portalAccess[portalKey(s.ci!)] !== false
                                ? t("group.blockPortal")
                                : t("group.enablePortal")}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeStudent(s.id)}
                              className="text-xs text-red-600 hover:underline"
                            >
                              {t("common.delete")}
                            </button>
                          </div>
                          {otherCourses.length > 0 ? (
                            <div className="flex items-center gap-1">
                              <select
                                value={moveTarget[s.id] ?? ""}
                                onChange={(e) =>
                                  setMoveTarget((prev) => ({
                                    ...prev,
                                    [s.id]: e.target.value,
                                  }))
                                }
                                className="max-w-[140px] rounded border border-slate-300 px-1 py-0.5 text-xs"
                              >
                                <option value="">{t("group.moveTo")}</option>
                                {otherCourses.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.label}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                disabled={!moveTarget[s.id] || loading}
                                onClick={() => moveStudent(s.id)}
                                className="text-xs font-semibold text-[var(--primary)] hover:underline disabled:opacity-50"
                              >
                                {t("common.move")}
                              </button>
                            </div>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}

        {portalAccessDirty ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
            <p className="text-sm text-amber-900">
              {t("group.portalDirty")}
            </p>
            <Button
              type="button"
              onClick={() => void savePortalAccess()}
              disabled={savingPortalAccess}
            >
              {savingPortalAccess ? t("common.saving") : t("group.savePortalAccess")}
            </Button>
          </div>
        ) : null}

        <form onSubmit={addStudent} className="grid gap-3 sm:grid-cols-2">
          <input
            required
            placeholder={t("common.document")}
            value={ci}
            onChange={(e) => setCi(e.target.value.toUpperCase())}
            className="input-field text-sm"
            autoComplete="off"
          />
          <input
            type="tel"
            placeholder={t("common.phoneShort")}
            value={phoneWhatsapp}
            onChange={(e) => setPhoneWhatsapp(e.target.value)}
            className="input-field text-sm"
            autoComplete="tel"
          />
          <input
            required
            placeholder={t("common.firstNames")}
            value={firstNames}
            onChange={(e) => setFirstNames(e.target.value)}
            className="input-field text-sm sm:col-span-2"
          />
          <input
            required
            placeholder={t("common.paternalSurname")}
            value={paternalSurname}
            onChange={(e) => setPaternalSurname(e.target.value)}
            className="input-field text-sm"
          />
          <input
            placeholder={t("common.maternalSurname")}
            value={maternalSurname}
            onChange={(e) => setMaternalSurname(e.target.value)}
            className="input-field text-sm"
          />
          {(firstNames || paternalSurname || maternalSurname) && (
            <p className="text-xs text-slate-500 sm:col-span-2">
              {t("group.reportNamePreview")}{" "}
              <strong>
                {composeFullName({ firstNames, paternalSurname, maternalSurname }) || "—"}
              </strong>
            </p>
          )}
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button type="submit" disabled={loading}>
              {t("group.addStudent")}
            </Button>
            <SpreadsheetImportButton
              label={t("common.loadList")}
              apiPath="/api/director/import/students"
              bodyExtra={{ defaultCourseId: course.id }}
              templateHref={IMPORT_TEMPLATES.students.href}
              templateDownloadName={IMPORT_TEMPLATES.students.downloadName}
              mapRows={mapStudentRows}
              onSuccess={() => router.refresh()}
            />
          </div>
        </form>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </Card>

      <Card>
        <h3 className="mb-1 font-semibold text-[var(--primary-dark)]">
          {t("group.recordTitle")}
        </h3>
        <p className="mb-3 text-sm text-slate-500">
          {t("group.recordHint")}
        </p>
        <Link
          href="/director/record"
          className="inline-flex rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-white"
        >
          {t("group.goRecord")}
        </Link>
      </Card>
    </div>
  );
}
