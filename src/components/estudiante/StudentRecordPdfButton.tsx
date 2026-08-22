"use client";

import { useState } from "react";

export function StudentRecordPdfButton({
  trackId,
  label = "Descargar PDF",
}: {
  trackId: string;
  label?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/estudiante/record/${trackId}/pdf`, {
        credentials: "include",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError((data as { error?: string }).error ?? "No se pudo descargar.");
        setLoading(false);
        return;
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition");
      const match = disposition?.match(/filename="([^"]+)"/);
      const filename = match?.[1] ?? `record-${trackId}.pdf`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Error de conexión.");
    }

    setLoading(false);
  }

  return (
    <div className="text-right">
      <button
        type="button"
        onClick={() => void download()}
        disabled={loading}
        className="text-lg font-bold uppercase tracking-wide text-[var(--primary)] transition hover:text-[var(--primary-light)] disabled:opacity-60"
      >
        {loading ? "Generando…" : label}
      </button>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

export function StudentConstanciaPdfButton({ label = "Descargar PDF" }: { label?: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/estudiante/constancia/pdf", { credentials: "include" });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError((data as { error?: string }).error ?? "No se pudo descargar.");
        setLoading(false);
        return;
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition");
      const match = disposition?.match(/filename="([^"]+)"/);
      const filename = match?.[1] ?? "constancia.pdf";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Error de conexión.");
    }

    setLoading(false);
  }

  return (
    <div className="text-right">
      <button
        type="button"
        onClick={() => void download()}
        disabled={loading}
        className="text-lg font-bold uppercase tracking-wide text-[var(--primary)] transition hover:text-[var(--primary-light)] disabled:opacity-60"
      >
        {loading ? "Generando…" : label}
      </button>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
