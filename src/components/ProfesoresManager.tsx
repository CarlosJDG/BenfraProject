"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useConfirm } from "@/components/ConfirmProvider";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Modal } from "@/components/Modal";
import {
  IMPORT_TEMPLATES,
  mapTeacherRows,
  SpreadsheetImportButton,
} from "@/components/SpreadsheetImportButton";
import { Alert, Button, Card, PageHeader } from "@/components/ui";

type Teacher = {
  id: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
};

export default function ProfesoresManager({ initialTeachers }: { initialTeachers: Teacher[] }) {
  const confirm = useConfirm();
  const { t, locale } = useLanguage();
  const dateLocale = locale === "es" ? "es-VE" : "en-US";
  const [teachers, setTeachers] = useState(initialTeachers);
  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setTeachers(initialTeachers);
  }, [initialTeachers]);

  async function refreshList() {
    const res = await fetch("/api/director/teachers");
    if (res.ok) {
      const data = await res.json();
      setTeachers(data.teachers ?? []);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    const res = await fetch("/api/director/teachers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name: fullName, email, password }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? t("teachersMgr.createError"));
      setLoading(false);
      return;
    }

    setSuccess(t("teachersMgr.created", { name: fullName }));
    setFullName("");
    setEmail("");
    setPassword("");
    setShowForm(false);
    await refreshList();
    setLoading(false);
  }

  async function deactivate(id: string, name: string) {
    const ok = await confirm({
      title: t("teachersMgr.deactivateTitle"),
      message: t("teachersMgr.deactivateMsg", { name }),
      confirmLabel: t("teachersMgr.deactivate"),
      variant: "danger",
    });
    if (!ok) return;

    setError(null);
    const res = await fetch(`/api/director/teachers/${id}`, { method: "PATCH" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error);
      return;
    }
    setSuccess(data.message ?? t("teachersMgr.deactivated"));
    await refreshList();
  }

  async function reactivate(id: string, name: string) {
    const ok = await confirm({
      title: t("teachersMgr.reactivateTitle"),
      message: t("teachersMgr.reactivateMsg", { name }),
      confirmLabel: t("teachersMgr.reactivate"),
    });
    if (!ok) return;

    const res = await fetch(`/api/director/teachers/${id}`, { method: "PUT" });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error);
      return;
    }
    setSuccess(t("teachersMgr.reactivated", { name }));
    await refreshList();
  }

  async function removePermanent(id: string, name: string) {
    const ok = await confirm({
      title: t("teachersMgr.deleteTitle"),
      message: t("teachersMgr.deleteMsg", { name }),
      confirmLabel: t("common.delete"),
      variant: "danger",
    });
    if (!ok) return;

    const res = await fetch(`/api/director/teachers/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error);
      return;
    }
    setSuccess(t("teachersMgr.deleted", { name }));
    await refreshList();
  }

  const active = teachers.filter((teacher) => teacher.is_active);
  const inactive = teachers.filter((teacher) => !teacher.is_active);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("teachersMgr.title")}
        action={
          <div className="flex flex-wrap gap-2">
            <SpreadsheetImportButton
              label={t("common.loadList")}
              apiPath="/api/director/import/teachers"
              templateHref={IMPORT_TEMPLATES.teachers.href}
              templateDownloadName={IMPORT_TEMPLATES.teachers.downloadName}
              mapRows={mapTeacherRows}
              onSuccess={() => void refreshList()}
            />
            <Button type="button" onClick={() => setShowForm(true)}>
              {t("teachersMgr.new")}
            </Button>
          </div>
        }
      />

      {error && <Alert variant="error">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        title={t("teachersMgr.registerTitle")}
        size="md"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" form="new-teacher-form" disabled={loading}>
              {loading ? t("common.creating") : t("teachersMgr.create")}
            </Button>
          </>
        }
      >
        <form id="new-teacher-form" onSubmit={handleCreate} className="space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            {t("teachersMgr.fullName")}
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="input-field mt-1"
              placeholder="YIOVELIN VILLASMIL"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            {t("teachersMgr.email")}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field mt-1"
              placeholder="profesor@benfra.edu"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            {t("teachersMgr.tempPassword")}
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field mt-1"
            />
          </label>
        </form>
      </Modal>

      <Card>
        <h3 className="mb-3 font-semibold text-[var(--primary-dark)]">
          {t("teachersMgr.active", { n: active.length })}
        </h3>
        {!active.length ? (
          <p className="text-sm text-slate-500">{t("teachersMgr.noneActive")}</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {active.map((teacher) => (
              <li
                key={teacher.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4"
              >
                <div className="min-w-[12rem] flex-1">
                  <Link
                    href={`/director/profesores/${teacher.id}`}
                    className="font-semibold text-[var(--primary-dark)] hover:text-[var(--primary)] hover:underline"
                  >
                    {teacher.full_name}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {t("teachersMgr.since", {
                      date: new Date(teacher.created_at).toLocaleDateString(dateLocale),
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/director/profesores/${teacher.id}`}>
                    <Button type="button" className="text-xs">
                      {t("teachersMgr.reportsFeedback")}
                    </Button>
                  </Link>
                  <Button
                    type="button"
                    variant="secondary"
                    className="text-xs"
                    onClick={() => deactivate(teacher.id, teacher.full_name)}
                  >
                    {t("teachersMgr.deactivate")}
                  </Button>
                  <button
                    type="button"
                    onClick={() => removePermanent(teacher.id, teacher.full_name)}
                    className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
                  >
                    {t("common.delete")}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {inactive.length > 0 && (
        <Card>
          <h3 className="mb-3 font-semibold text-slate-600">
            {t("teachersMgr.inactive", { n: inactive.length })}
          </h3>
          <ul className="divide-y divide-slate-100">
            {inactive.map((teacher) => (
              <li
                key={teacher.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div>
                  <Link
                    href={`/director/profesores/${teacher.id}`}
                    className="font-medium text-slate-600 hover:text-[var(--primary)] hover:underline"
                  >
                    {teacher.full_name}
                  </Link>
                </div>
                <div className="flex gap-2">
                  <Link href={`/director/profesores/${teacher.id}`}>
                    <Button type="button" variant="secondary" className="text-xs">
                      {t("teachersMgr.viewReports")}
                    </Button>
                  </Link>
                  <Button
                    type="button"
                    variant="secondary"
                    className="text-xs"
                    onClick={() => reactivate(teacher.id, teacher.full_name)}
                  >
                    {t("teachersMgr.reactivate")}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
