"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Alert, Button, Card } from "@/components/ui";

export function DirectorWhatsAppEditor({
  initialPhone,
}: {
  initialPhone: string | null;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const [phone, setPhone] = useState(initialPhone ?? "");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setError(null);

    const res = await fetch("/api/director/contact", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone_whatsapp: phone }),
    });
    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? "No se pudo guardar.");
      setLoading(false);
      return;
    }

    setMessage("WhatsApp del director guardado. Recibirás avisos cuando un profesor envíe un informe.");
    setLoading(false);
    router.refresh();
  }

  return (
    <Card>
      <h3 className="text-sm font-bold text-[var(--primary-dark)]">{t("director.yourWhatsapp")}</h3>
      <p className="mt-1 text-sm text-slate-600">{t("wa.directorHint")}</p>
      <form onSubmit={save} className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-[12rem] flex-1">
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {t("wa.numberShort")}
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="input-field text-sm"
            placeholder="WhatsApp"
          />
        </div>
        <Button type="submit" disabled={loading}>
          {loading ? t("common.saving") : t("common.save")}
        </Button>
      </form>
      {message ? <Alert variant="success">{message}</Alert> : null}
      {error ? <Alert variant="error">{error}</Alert> : null}
    </Card>
  );
}
