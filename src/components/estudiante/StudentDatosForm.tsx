"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, Card } from "@/components/ui";

export function StudentDatosForm({
  initialPhone,
  initialEmail,
}: {
  initialPhone: string;
  initialEmail: string;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const [phoneWhatsapp, setPhoneWhatsapp] = useState(initialPhone);
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setError(null);

    const res = await fetch("/api/estudiante/datos", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phoneWhatsapp, email }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? t("studentData.saveError"));
      setLoading(false);
      return;
    }

    setMessage(t("studentData.saved"));
    setLoading(false);
    router.refresh();
  }

  return (
    <Card>
      <h2 className="font-semibold text-[var(--primary-dark)]">{t("studentData.title")}</h2>
      <p className="mt-1 text-sm text-slate-600">{t("studentData.hint")}</p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            {t("table.phone")}
          </label>
          <input
            type="tel"
            value={phoneWhatsapp}
            onChange={(e) => setPhoneWhatsapp(e.target.value)}
            className="input-field"
            placeholder="WhatsApp"
            autoComplete="tel"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            {t("studentData.emailOptional")}
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field"
            placeholder="you@email.com"
          />
        </div>

        {message && (
          <p className="rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {message}
          </p>
        )}
        {error && (
          <p className="rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <Button type="submit" disabled={loading}>
          {loading ? t("common.saving") : t("common.saveChanges")}
        </Button>
      </form>
    </Card>
  );
}
