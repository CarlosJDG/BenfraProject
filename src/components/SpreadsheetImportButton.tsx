"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Modal } from "@/components/Modal";
import { Button } from "@/components/ui";
import { parseSpreadsheetFile, pick } from "@/lib/spreadsheet-parse";

type ImportResult = {
  created: number;
  errors: { row: number; message: string }[];
  credentials?: { full_name: string; email: string; password: string }[];
};

type SpreadsheetImportButtonProps = {
  label: string;
  variant?: "primary" | "secondary" | "outline";
  apiPath: string;
  bodyExtra?: Record<string, unknown>;
  templateHref: string;
  templateDownloadName: string;
  mapRows: (rows: Record<string, string>[]) => unknown[];
  onSuccess?: (result: ImportResult) => void;
};

export function SpreadsheetImportButton({
  label,
  variant = "secondary",
  apiPath,
  bodyExtra,
  templateHref,
  templateDownloadName,
  mapRows,
  onSuccess,
}: SpreadsheetImportButtonProps) {
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);

  async function handleFile(file: File) {
    setBusy(true);
    setError(null);
    setResult(null);

    try {
      const sheet = await parseSpreadsheetFile(file);
      if (!sheet.rows.length) {
        setError("El archivo no tiene filas de datos.");
        setShowResult(true);
        return;
      }

      const payload = mapRows(sheet.rows);
      const res = await fetch(apiPath, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: payload, ...bodyExtra }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No se pudo importar la lista.");
        setShowResult(true);
        return;
      }

      const importResult = data as ImportResult;
      setResult(importResult);
      setShowResult(true);
      onSuccess?.(importResult);
      router.refresh();
    } catch {
      setError("No se pudo leer el archivo. Usa la plantilla Excel oficial (.xlsx).");
      setShowResult(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
          e.target.value = "";
        }}
      />
      <Button
        type="button"
        variant={variant}
        disabled={busy}
        onClick={() => inputRef.current?.click()}
      >
        {busy ? t("sweep.importing") : label}
      </Button>
      <a
        href={templateHref}
        download={templateDownloadName}
        className="inline-flex items-center justify-center rounded-xl border-2 border-[var(--primary)]/25 bg-white px-4 py-2.5 text-sm font-semibold text-[var(--primary)] transition-all hover:bg-[var(--primary)]/5"
      >
        {t("sweep.excelTemplate")}
      </a>

      <Modal
        open={showResult}
        onClose={() => setShowResult(false)}
        title={t("sweep.importResult")}
        size="md"
        footer={
          <Button type="button" onClick={() => setShowResult(false)}>
            {t("common.close")}
          </Button>
        }
      >
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {result ? (
          <div className="space-y-3 text-sm">
            <p className="font-medium text-emerald-700">
              {t("sweep.importedOk", { n: result.created })}
            </p>
            {result.errors.length > 0 ? (
              <div>
                <p className="font-medium text-amber-700">
                  {t("sweep.importRowErrors", { n: result.errors.length })}
                </p>
                <ul className="mt-1 max-h-48 list-inside list-disc overflow-y-auto text-slate-700">
                  {result.errors.map((e) => (
                    <li key={`${e.row}-${e.message}`}>
                      {t("sweep.importRow", { row: e.row, message: e.message })}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {result.credentials && result.credentials.length > 0 ? (
              <div>
                <p className="font-medium text-slate-700">{t("sweep.generatedPasswords")}</p>
                <ul className="mt-1 max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs text-slate-600">
                  {result.credentials.map((c) => (
                    <li key={c.email}>
                      {c.full_name} — {c.email} — {c.password}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </>
  );
}

export function mapTeacherRows(rows: Record<string, string>[]) {
  return rows.map((row) => ({
    full_name: pick(row, ["nombre", "full_name", "name"]),
    email: pick(row, ["email", "correo", "correo_electronico"]),
    password: pick(row, ["contraseña", "contrasena", "password", "clave"]),
  }));
}

export function mapStudentRows(rows: Record<string, string>[]) {
  return rows.map((row) => ({
    ci: pick(row, ["documento", "ci", "cedula", "cedula_identidad"]),
    first_names: pick(row, ["nombres", "first_names", "nombre_s", "name"]),
    paternal_surname: pick(row, [
      "apellido_paterno",
      "paternal_surname",
      "primer_apellido",
      "apellido1",
    ]),
    maternal_surname: pick(row, [
      "apellido_materno",
      "maternal_surname",
      "segundo_apellido",
      "apellido2",
    ]),
    full_name: pick(row, ["nombre", "nombre_completo", "full_name"]),
    phone: pick(row, ["telefono", "phone", "whatsapp", "phone_whatsapp"]),
    program_group: pick(row, ["programa", "program_group", "grupo"]),
    level_number: pick(row, ["nivel", "level", "level_number"]),
    schedule_time: pick(row, ["horario", "schedule", "schedule_time"]),
    course_id: pick(row, ["course_id", "grupo_id", "id_grupo"]),
  }));
}

export const IMPORT_TEMPLATES = {
  teachers: {
    href: "/plantillas/benfra-profesores.xlsx",
    downloadName: "Benfra-Plantilla-Profesores.xlsx",
  },
  students: {
    href: "/plantillas/benfra-estudiantes.xlsx",
    downloadName: "Benfra-Plantilla-Estudiantes.xlsx",
  },
} as const;
