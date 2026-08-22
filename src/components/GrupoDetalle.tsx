"use client";

import Link from "next/link";
import { PDF_LINKS } from "@/lib/pdf-links";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useConfirm } from "@/components/ConfirmProvider";
import { programGroupLabel } from "@/lib/program-groups";
import { friendlyDbError } from "@/lib/db-errors";
import { formatDocumentHint, formatPhoneHint, isValidDocumentId } from "@/lib/identity";
import { BackLink, Button, Card } from "@/components/ui";

type Student = {
  id: string;
  row_number: number;
  ci: string | null;
  full_name: string;
  phone_whatsapp?: string | null;
};

export default function GrupoDetalle({
  course,
  students: initialStudents,
  teacherName,
  bookName,
}: {
  course: {
    id: string;
    level_number: number;
    schedule_time: string;
    program_group: string;
    is_active: boolean;
    academic_period: string;
  };
  students: Student[];
  teacherName: string;
  bookName: string;
}) {
  const router = useRouter();
  const supabase = createClient();
  const confirm = useConfirm();
  const [students, setStudents] = useState(initialStudents);
  const [ci, setCi] = useState("");
  const [phoneWhatsapp, setPhoneWhatsapp] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function addStudent(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!ci.trim()) {
      setError("El documento de identidad es obligatorio para el portal del estudiante.");
      setLoading(false);
      return;
    }

    if (!isValidDocumentId(ci)) {
      setError("Documento inválido. Usa cédula, pasaporte o ID (mín. 3 caracteres).");
      setLoading(false);
      return;
    }

    const res = await fetch("/api/director/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId: course.id,
        ci: ci.trim(),
        fullName,
        phoneWhatsapp: phoneWhatsapp.trim(),
      }),
    });

    const result = await res.json();

    if (!res.ok) {
      setError(friendlyDbError(result.error ?? "No se pudo agregar el estudiante."));
      setLoading(false);
      return;
    }

    const data = result.student;
    if (!data) {
      setError("No se pudo agregar el estudiante.");
      setLoading(false);
      return;
    }

    if (result.warning) {
      setError(result.warning);
    }

    setStudents((prev) => [...prev, data]);
    setCi("");
    setPhoneWhatsapp("");
    setFullName("");
    setLoading(false);
    router.refresh();
  }

  async function removeStudent(id: string) {
    const ok = await confirm({
      title: "Eliminar estudiante",
      message: "¿Eliminar este estudiante del grupo?",
      confirmLabel: "Eliminar",
      variant: "danger",
    });
    if (!ok) return;
    const { error: delError } = await supabase.from("students").delete().eq("id", id);
    if (delError) {
      setError(delError.message);
      return;
    }
    setStudents((prev) => prev.filter((s) => s.id !== id));
  }

  async function toggleActive() {
    const newActive = !course.is_active;
    const ok = await confirm({
      title: newActive ? "Reactivar grupo" : "Desactivar grupo",
      message: newActive
        ? "¿Reactivar este grupo para el profesor?"
        : "¿Desactivar este grupo? El profesor ya no lo verá (grupos rotativos).",
      confirmLabel: newActive ? "Reactivar" : "Desactivar",
      variant: newActive ? "default" : "danger",
    });
    if (!ok) return;

    const { error: updError } = await supabase
      .from("courses")
      .update({ is_active: newActive })
      .eq("id", course.id);

    if (updError) {
      setError(updError.message);
      return;
    }
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <BackLink href="/director/grupos" label="Gestión de grupos" />

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-[var(--primary)]">
              Grupo · {programGroupLabel(course.program_group)}
            </p>
            <h2 className="mt-1 text-xl font-bold text-[var(--primary-dark)]">
              Nivel {String(course.level_number).padStart(2, "0")}
            </h2>
            <p className="text-sm font-medium text-slate-600">{bookName}</p>
            <p className="mt-2 text-sm text-slate-600">🕐 {course.schedule_time}</p>
            <p className="text-sm text-slate-600">👤 Profesor: {teacherName}</p>
            <p className="text-sm text-slate-500">Periodo: {course.academic_period}</p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              course.is_active
                ? "bg-green-100 text-green-800"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            {course.is_active ? "Activo" : "Inactivo"}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={PDF_LINKS.template(course.id)} download>
            <Button type="button" variant="secondary">
              Descargar plantilla PDF
            </Button>
          </a>
          <Button
            variant={course.is_active ? "secondary" : "primary"}
            onClick={toggleActive}
          >
            {course.is_active ? "Desactivar grupo (rotación)" : "Reactivar grupo"}
          </Button>
        </div>
      </Card>

      <Card>
        <h3 className="mb-1 font-semibold text-[var(--primary-dark)]">
          Base de alumnos ({students.length})
        </h3>
        <p className="mb-4 text-sm text-slate-500">
          Registra aquí la lista del grupo. Documento y teléfono aceptan formatos de cualquier país
          (cédula, pasaporte, +código de país). El profesor no edita alumnos: al crear el informe,
          estos nombres se cargan automáticamente.
        </p>

        {students.length > 0 && (
          <div className="mb-4 overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-100 text-left">
                <tr>
                  <th className="px-3 py-2">Nº</th>
                  <th className="px-3 py-2">Documento</th>
                  <th className="px-3 py-2">Teléfono / WhatsApp</th>
                  <th className="px-3 py-2">Nombre</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id} className="border-t border-slate-100">
                    <td className="px-3 py-2">{s.row_number}</td>
                    <td className="px-3 py-2">{s.ci ?? "—"}</td>
                    <td className="px-3 py-2">{s.phone_whatsapp ?? "—"}</td>
                    <td className="px-3 py-2">{s.full_name}</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => removeStudent(s.id)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <form onSubmit={addStudent} className="grid gap-3 sm:grid-cols-2">
          <input
            required
            placeholder="Documento (cédula, pasaporte…)"
            value={ci}
            onChange={(e) => setCi(e.target.value.toUpperCase())}
            className="input-field text-sm"
            autoComplete="off"
            title={formatDocumentHint()}
          />
          <input
            type="tel"
            placeholder="Teléfono + código país"
            value={phoneWhatsapp}
            onChange={(e) => setPhoneWhatsapp(e.target.value)}
            className="input-field text-sm"
            autoComplete="tel"
            title={formatPhoneHint()}
          />
          <input
            required
            placeholder="Nombre completo del estudiante"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="input-field text-sm sm:col-span-2"
          />
          <Button type="submit" disabled={loading} className="sm:col-span-2">
            + Agregar estudiante
          </Button>
        </form>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </Card>
    </div>
  );
}
