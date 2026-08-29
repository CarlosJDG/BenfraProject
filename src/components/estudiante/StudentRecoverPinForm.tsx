"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandMotionLogo } from "@/components/BrandMotionLogo";
import { formatDocumentHint } from "@/lib/identity";

export function StudentRecoverPinForm() {
  const router = useRouter();
  const [ci, setCi] = useState("");
  const [email, setEmail] = useState("");
  const [phoneWhatsapp, setPhoneWhatsapp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/estudiante/recuperar-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ci: ci.trim(),
          email: email.trim() || undefined,
          phoneWhatsapp: phoneWhatsapp.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "No se pudo restablecer el PIN.");
        return;
      }

      setSuccess(data.message ?? "PIN restablecido.");
      setTimeout(() => router.push("/estudiante/login"), 2500);
    } catch {
      setError("No se pudo restablecer el PIN. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[var(--primary-dark)] via-[var(--primary)] to-slate-800" />
      <div className="relative w-full max-w-md animate-page-in rounded-3xl border border-white/20 bg-white/95 p-8 shadow-[var(--shadow-modal)] backdrop-blur-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandMotionLogo size={176} className="mb-5" />
          <h1 className="text-xl font-bold text-[var(--primary-dark)]">Recuperar PIN</h1>
        </div>

        {success ? (
          <p className="rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
            {success}
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Documento</label>
              <input
                type="text"
                required
                value={ci}
                onChange={(e) => setCi(e.target.value.toUpperCase())}
                className="input-field"
                placeholder="Cédula, pasaporte o ID"
              />
              <p className="mt-1 text-xs text-slate-500">{formatDocumentHint()}</p>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Correo registrado
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                placeholder="Opcional si usas WhatsApp"
                autoComplete="email"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                WhatsApp registrado
              </label>
              <input
                type="tel"
                value={phoneWhatsapp}
                onChange={(e) => setPhoneWhatsapp(e.target.value)}
                className="input-field"
                placeholder="Opcional si usas correo"
              />
            </div>
            <p className="text-xs text-slate-500">
              Debes ingresar el correo o WhatsApp que tienes registrado en la academia.
            </p>
            {error ? (
              <p className="rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[var(--primary)] py-3 font-semibold text-white shadow-md transition hover:bg-[var(--primary-light)] disabled:opacity-50"
            >
              {loading ? "Verificando…" : "Restablecer PIN"}
            </button>
          </form>
        )}

        <Link
          href="/estudiante/login"
          className="mt-6 block text-center text-sm font-medium text-[var(--primary)] hover:underline"
        >
          ← Volver al login
        </Link>
      </div>
    </main>
  );
}
