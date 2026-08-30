"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useConfirm } from "@/components/ConfirmProvider";

export function DeleteDraftReportButton({
  reportId,
  label = "Eliminar borrador",
  onDeleted,
}: {
  reportId: string;
  label?: string;
  onDeleted?: () => void;
}) {
  const confirm = useConfirm();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    const ok = await confirm({
      title: "Eliminar borrador",
      message:
        "¿Eliminar este borrador? Se perderán las calificaciones no enviadas. Esta acción no se puede deshacer.",
      confirmLabel: "Eliminar",
      cancelLabel: "Cancelar",
      variant: "danger",
    });
    if (!ok) return;

    setLoading(true);
    setError(null);

    const res = await fetch(`/api/reports/${reportId}`, { method: "DELETE" });
    const data = (await res.json().catch(() => ({}))) as { error?: string };

    if (!res.ok) {
      setError(data.error ?? "No se pudo eliminar.");
      setLoading(false);
      return;
    }

    onDeleted?.();
    router.refresh();
    setLoading(false);
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => void handleDelete()}
        disabled={loading}
        className="benfra-btn w-full !border-red-200 !bg-red-50 !text-red-700 hover:!bg-red-100 disabled:opacity-60"
      >
        {loading ? "Eliminando…" : label}
      </button>
      {error ? <p className="mt-2 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
