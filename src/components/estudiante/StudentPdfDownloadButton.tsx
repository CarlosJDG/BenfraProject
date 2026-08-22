"use client";

import { useState } from "react";
import { friendlyDbError } from "@/lib/db-errors";

export function StudentPdfDownloadButton({
  reportId,
  label = "Descargar PDF",
}: {
  reportId: string;
  label?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/estudiante/informes/${reportId}/pdf`, {
        credentials: "include",
      });

      if (!res.ok) {
        let msg = "No se pudo descargar el informe.";
        try {
          const data = await res.json();
          msg = friendlyDbError(data.error ?? msg);
        } catch {
          /* respuesta no JSON */
        }
        setError(msg);
        setLoading(false);
        return;
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition");
      const match = disposition?.match(/filename="([^"]+)"/);
      const filename = match?.[1] ?? `informe-${reportId}.pdf`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Error de conexión al descargar.");
    }

    setLoading(false);
  }

  return (
    <div className="text-right">
      <button
        type="button"
        onClick={() => void download()}
        disabled={loading}
        className="inline-flex rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--primary-light)] disabled:opacity-60"
      >
        {loading ? "Descargando…" : label}
      </button>
      {error ? <p className="mt-2 max-w-xs text-left text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
