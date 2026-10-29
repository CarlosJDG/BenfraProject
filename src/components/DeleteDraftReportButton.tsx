"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useConfirm } from "@/components/ConfirmProvider";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export function DeleteDraftReportButton({
  reportId,
  label,
  onDeleted,
}: {
  reportId: string;
  label?: string;
  onDeleted?: () => void;
}) {
  const confirm = useConfirm();
  const router = useRouter();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const buttonLabel = label ?? t("draft.delete");

  async function handleDelete() {
    const ok = await confirm({
      title: t("draft.deleteTitle"),
      message: t("draft.deleteMsg"),
      confirmLabel: t("common.delete"),
      cancelLabel: t("common.cancel"),
      variant: "danger",
    });
    if (!ok) return;

    setLoading(true);
    setError(null);

    const res = await fetch(`/api/reports/${reportId}`, { method: "DELETE" });
    const data = (await res.json().catch(() => ({}))) as { error?: string };

    if (!res.ok) {
      setError(data.error ?? t("draft.deleteError"));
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
        {loading ? t("draft.deleting") : buttonLabel}
      </button>
      {error ? <p className="mt-2 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
