"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useConfirm } from "@/components/ConfirmProvider";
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
      setError(data.error ?? "Error al crear profesor.");
      setLoading(false);
      return;
    }

    setSuccess(`Profesor ${fullName} creado. Ya puede iniciar sesión.`);
    setFullName("");
    setEmail("");
    setPassword("");
    setShowForm(false);
    await refreshList();
    setLoading(false);
  }

  async function deactivate(id: string, name: string) {
    const ok = await confirm({
      title: "Dar de baja",
      message: `¿Dar de baja a ${name}? No podrá entrar; sus informes anteriores se conservan.`,
      confirmLabel: "Dar de baja",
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
    setSuccess(data.message ?? "Profesor dado de baja.");
    await refreshList();
  }

  async function reactivate(id: string, name: string) {
    const ok = await confirm({
      title: "Reactivar profesor",
      message: `¿Reactivar a ${name}? Podrá volver a iniciar sesión.`,
      confirmLabel: "Reactivar",
    });
    if (!ok) return;

    const res = await fetch(`/api/director/teachers/${id}`, { method: "PUT" });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error);
      return;
    }
    setSuccess(`${name} reactivado.`);
    await refreshList();
  }

  async function removePermanent(id: string, name: string) {
    const ok = await confirm({
      title: "Eliminar permanentemente",
      message: `¿Eliminar a ${name}? Solo funciona si no tiene informes. Esta acción no se puede deshacer.`,
      confirmLabel: "Eliminar",
      variant: "danger",
    });
    if (!ok) return;

    const res = await fetch(`/api/director/teachers/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error);
      return;
    }
    setSuccess(`${name} eliminado.`);
    await refreshList();
  }

  const active = teachers.filter((t) => t.is_active);
  const inactive = teachers.filter((t) => !t.is_active);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profesores"
        action={
          <div className="flex flex-wrap gap-2">
            <SpreadsheetImportButton
              label="Cargar lista"
              apiPath="/api/director/import/teachers"
              templateHref={IMPORT_TEMPLATES.teachers.href}
              templateDownloadName={IMPORT_TEMPLATES.teachers.downloadName}
              mapRows={mapTeacherRows}
              onSuccess={() => void refreshList()}
            />
            <Button type="button" onClick={() => setShowForm(true)}>
              + Nuevo profesor
            </Button>
          </div>
        }
      />

      {error && <Alert variant="error">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        title="Registrar nuevo profesor"
        size="md"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="new-teacher-form" disabled={loading}>
              {loading ? "Creando…" : "Crear profesor"}
            </Button>
          </>
        }
      >
        <form id="new-teacher-form" onSubmit={handleCreate} className="space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Nombre completo
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="input-field mt-1"
              placeholder="YIOVELIN VILLASMIL"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Correo electrónico (usuario de acceso)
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
            Contraseña temporal (mín. 8 caracteres)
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
        <h3 className="mb-3 font-semibold text-[var(--primary-dark)]">Activos ({active.length})</h3>
        {!active.length ? (
          <p className="text-sm text-slate-500">No hay profesores activos.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {active.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-[12rem] flex-1">
                  <Link
                    href={`/director/profesores/${t.id}`}
                    className="font-semibold text-[var(--primary-dark)] hover:text-[var(--primary)] hover:underline"
                  >
                    {t.full_name}
                  </Link>
                  <p className="text-xs text-slate-500">
                    Desde {new Date(t.created_at).toLocaleDateString("es-VE")}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/director/profesores/${t.id}`}>
                    <Button type="button" className="text-xs">
                      Informes y retroalimentación
                    </Button>
                  </Link>
                  <Button
                    type="button"
                    variant="secondary"
                    className="text-xs"
                    onClick={() => deactivate(t.id, t.full_name)}
                  >
                    Dar de baja
                  </Button>
                  <button
                    type="button"
                    onClick={() => removePermanent(t.id, t.full_name)}
                    className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
                  >
                    Eliminar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {inactive.length > 0 && (
        <Card>
          <h3 className="mb-3 font-semibold text-slate-600">Inactivos ({inactive.length})</h3>
          <ul className="divide-y divide-slate-100">
            {inactive.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <Link
                    href={`/director/profesores/${t.id}`}
                    className="font-medium text-slate-600 hover:text-[var(--primary)] hover:underline"
                  >
                    {t.full_name}
                  </Link>
                </div>
                <div className="flex gap-2">
                  <Link href={`/director/profesores/${t.id}`}>
                    <Button type="button" variant="secondary" className="text-xs">
                      Ver informes
                    </Button>
                  </Link>
                  <Button
                    type="button"
                    variant="secondary"
                    className="text-xs"
                    onClick={() => reactivate(t.id, t.full_name)}
                  >
                    Reactivar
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
