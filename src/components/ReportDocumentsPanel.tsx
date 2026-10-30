"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { PDF_LINKS } from "@/lib/pdf-links";
import { Button, Card } from "@/components/ui";

type ScanInfo = {
  name: string | null;
  uploadedAt: string | null;
};

export function ReportDocumentsPanel({
  reportId,
  courseId,
  directorMode,
  canUpload,
  initialScan,
  backBasePath,
}: {
  reportId?: string;
  courseId: string;
  directorMode?: boolean;
  canUpload: boolean;
  initialScan?: ScanInfo;
  backBasePath: "director" | "profesor";
}) {
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const [scan, setScan] = useState<ScanInfo>(
    initialScan ?? { name: null, uploadedAt: null }
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleUpload(file: File) {
    if (!reportId) {
      setMessage("Guarda el informe primero para poder subir el PDF escaneado.");
      return;
    }

    if (file.type !== "application/pdf") {
      setMessage("Solo se permiten archivos PDF.");
      return;
    }

    setBusy(true);
    setMessage(null);

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(PDF_LINKS.scan(reportId), {
      method: "POST",
      body: formData,
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      setMessage(data.error ?? "No se pudo subir el PDF.");
      setBusy(false);
      return;
    }

    setScan({
      name: data.scan_original_name ?? file.name,
      uploadedAt: data.scan_uploaded_at ?? new Date().toISOString(),
    });
    setMessage("PDF subido correctamente.");
    setBusy(false);
  }

  async function handleDelete() {
    if (!reportId || !scan.name) return;
    if (!confirm(t("docs.deleteScanConfirm"))) return;

    setBusy(true);
    setMessage(null);

    const res = await fetch(PDF_LINKS.scan(reportId), { method: "DELETE" });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      setMessage(data.error ?? "No se pudo eliminar.");
      setBusy(false);
      return;
    }

    setScan({ name: null, uploadedAt: null });
    setMessage("PDF eliminado.");
    setBusy(false);
  }

  return (
    <Card className="mt-4">
      <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--primary-dark)]">
        Documentos PDF
      </h3>
      <p className="mt-2 text-sm text-slate-600">
        Descarga la plantilla en blanco o el informe en PDF
        {directorMode ? " (incluye tus correcciones)" : ""}. También puedes completar la
        plantilla a mano y subir el PDF escaneado.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <a href={PDF_LINKS.template(courseId)} download>
          <Button type="button" variant="secondary">
            {t("group.downloadTemplate")}
          </Button>
        </a>
        {reportId ? (
          <a href={PDF_LINKS.report(reportId)} download>
            <Button type="button" variant="secondary">
              {directorMode
                ? t("docs.downloadReportPdf")
                : t("docs.downloadReportFeedbackPdf")}
            </Button>
          </a>
        ) : null}
      </div>

      <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-4">
        <p className="text-sm font-semibold text-slate-700">PDF escaneado (informe a mano)</p>
        {!reportId ? (
          <p className="mt-2 text-sm text-slate-500">
            Cuando el informe esté creado podrás subir el PDF escaneado aquí.
          </p>
        ) : scan.name ? (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <div className="text-sm text-slate-700">
              <span className="font-medium">{scan.name}</span>
              {scan.uploadedAt ? (
                <span className="ml-2 text-slate-500">
                  · {new Date(scan.uploadedAt).toLocaleString("es-VE")}
                </span>
              ) : null}
            </div>
            <a
              href={PDF_LINKS.scan(reportId)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-[var(--primary)] hover:underline"
            >
              Abrir PDF
            </a>
            {canUpload ? (
              <Button type="button" variant="secondary" disabled={busy} onClick={handleDelete}>
                Eliminar
              </Button>
            ) : null}
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-500">
            Aún no hay PDF subido.
            {!canUpload
              ? " El informe ya fue enviado; solo el director puede adjuntar o reemplazar PDFs."
              : " Sube el PDF del informe completado a mano."}
          </p>
        )}

        {canUpload && reportId ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleUpload(file);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
            >
              {scan.name ? "Reemplazar PDF" : "Subir PDF escaneado"}
            </Button>
            <span className="text-xs text-slate-500">Solo PDF · máx. 10 MB</span>
          </div>
        ) : null}
      </div>

      {message ? <p className="mt-3 text-sm text-slate-600">{message}</p> : null}

      {backBasePath === "profesor" && !directorMode ? (
        <p className="mt-3 text-xs text-slate-500">
          Tras enviar el informe podrás descargar el PDF con la retroalimentación del director.
        </p>
      ) : null}
    </Card>
  );
}
