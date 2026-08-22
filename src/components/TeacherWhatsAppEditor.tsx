"use client";

import { useState } from "react";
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
      setMessage(data.error ?? "No se pudo guardar.");
      setBusy(false);
      return;
    }

    setSaved(phone.trim());
    setMessage("WhatsApp guardado.");
    setBusy(false);
  }

  return (
    <Card>
      <h3 className="text-sm font-bold text-[var(--primary-dark)]">WhatsApp de {teacherName}</h3>
      <p className="mt-1 text-sm text-slate-600">
        Número con código de país (ej. 584241234567 o 0424-1234567). Se usa para enviar informes y
        retroalimentación.
      </p>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label className="min-w-[14rem] flex-1 text-sm">
          <span className="font-medium text-slate-700">Número WhatsApp</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="584241234567"
            className="input-field mt-1"
          />
        </label>
        <Button type="button" disabled={busy || phone.trim() === saved} onClick={() => void save()}>
          {busy ? "Guardando…" : "Guardar"}
        </Button>
      </div>
      {message ? <p className="mt-2 text-sm text-slate-600">{message}</p> : null}
    </Card>
  );
}
