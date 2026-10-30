"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, Card } from "@/components/ui";

export function TeacherWhatsAppEditor({
  teacherId,
  teacherName,
  initialPhone,
}: {
  teacherId: string;
  teacherName: string;
  initialPhone: string | null;
}) {
  const { t } = useLanguage();
  const [phone, setPhone] = useState(initialPhone ?? "");
  const [saved, setSaved] = useState(initialPhone ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setMessage(null);

    const res = await fetch(`/api/director/teachers/${teacherId}/contact`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone_whatsapp: phone.trim() || null }),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      setMessage(data.error ?? t("sweep.saveError"));
      setBusy(false);
      return;
    }

    setSaved(phone.trim());
    setMessage(t("sweep.waSaved"));
    setBusy(false);
  }

  return (
    <Card>
      <h3 className="text-sm font-bold text-[var(--primary-dark)]">
        {t("sweep.waOfTeacher", { name: teacherName })}
      </h3>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label className="min-w-[14rem] flex-1 text-sm">
          <span className="font-medium text-slate-700">{t("wa.numberLabel")}</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="WhatsApp"
            className="input-field mt-1"
          />
        </label>
        <Button type="button" disabled={busy || phone.trim() === saved} onClick={() => void save()}>
          {busy ? t("common.saving") : t("common.save")}
        </Button>
      </div>
      {message ? <p className="mt-2 text-sm text-slate-600">{message}</p> : null}
    </Card>
  );
}
