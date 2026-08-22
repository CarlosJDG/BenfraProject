"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui";
import { formatPhoneHint } from "@/lib/identity";

export function StudentDatosForm({
  initialPhone,
  initialEmail,
}: {
  initialPhone: string;
  initialEmail: string;
}) {
  const router = useRouter();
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
      setError(data.error ?? "No se pudieron guardar los datos.");
      setLoading(false);
      return;
    }

    setMessage("Datos actualizados correctamente.");
    setLoading(false);
    router.refresh();
  }

  return (
    <Card>
      <h2 className="font-semibold text-[var(--primary-dark)]">Mis datos de contacto</h2>
      <p className="mt-1 text-sm text-slate-600">
        Actualiza tu WhatsApp y correo para recibir resultados y avisos de la academia.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Teléfono / WhatsApp
          </label>
          <input
            type="tel"
            value={phoneWhatsapp}
            onChange={(e) => setPhoneWhatsapp(e.target.value)}
            className="input-field"
            placeholder="+58 414… · +1 305… · +57 300…"
            autoComplete="tel"
            title={formatPhoneHint()}
          />
          <p className="mt-1 text-xs text-slate-500">{formatPhoneHint()}</p>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Correo (opcional)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field"
            placeholder="tu@correo.com"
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
          {loading ? "Guardando…" : "Guardar cambios"}
        </Button>
      </form>
    </Card>
  );
}
