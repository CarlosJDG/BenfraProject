"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandMotionLogo } from "@/components/BrandMotionLogo";
import { InAppBrowserHint, storeStudentSessionToken } from "@/components/InAppBrowserHint";
import { formatDocumentHint } from "@/lib/identity";

export function StudentLoginForm() {
  const router = useRouter();
  const [ci, setCi] = useState("");
  const [pin, setPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [needsPin, setNeedsPin] = useState(false);
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const payload: { ci: string; pin?: string; newPin?: string } = { ci: ci.trim() };

    if (needsPin) {
      if (newPin.length < 4) {
        setError("El PIN debe tener al menos 4 dígitos.");
        setLoading(false);
        return;
      }
      if (newPin !== confirmPin) {
        setError("Los PIN no coinciden.");
        setLoading(false);
        return;
      }
      payload.newPin = newPin;
    } else {
      payload.pin = pin;
    }

    const res = await fetch("/api/estudiante/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (data.needsPin) {
      setNeedsPin(true);
      setFullName(data.fullName ?? "");
      setLoading(false);
      return;
    }

    if (!res.ok) {
      setError(data.error ?? "No se pudo iniciar sesión.");
      setLoading(false);
      return;
    }

    if (typeof data.sessionToken === "string") {
      storeStudentSessionToken(data.sessionToken);
    }

    router.push("/estudiante/auth-bridge");
    router.refresh();
  }

  return (
    <main className="relative flex min-h-[100dvh] items-center justify-center overflow-x-hidden px-4">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[var(--primary-dark)] via-[var(--primary)] to-slate-800" />
      <div className="pointer-events-none absolute -left-24 top-20 h-64 w-64 rounded-full bg-white/5 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-10 h-72 w-72 rounded-full bg-[var(--accent)]/20 blur-3xl" />

      <div className="relative w-full max-w-md animate-page-in rounded-3xl border border-white/20 bg-white/95 p-8 shadow-[var(--shadow-modal)] backdrop-blur-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandMotionLogo size={176} className="mb-5" />
          <h1 className="text-xl font-bold text-[var(--primary-dark)]">Portal del estudiante</h1>
          {needsPin && fullName ? (
            <p className="mt-3 text-sm text-slate-600">
              Bienvenido/a, <strong>{fullName}</strong>. Configura tu PIN personal.
            </p>
          ) : (
            <p className="mt-3 text-sm text-slate-500">Ingresa con tu documento y PIN</p>
          )}
        </div>

        <InAppBrowserHint loginUrl="https://benfraenglish.vercel.app/estudiante/login" />

        <form onSubmit={handleSubmit} className="space-y-4">
          {!needsPin ? (
            <>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Documento de identidad
                </label>
                <input
                  type="text"
                  required
                  value={ci}
                  onChange={(e) => setCi(e.target.value.toUpperCase())}
                  className="input-field"
                  placeholder="Cédula, pasaporte o ID"
                  autoComplete="username"
                  title={formatDocumentHint()}
                />
                <p className="mt-1 text-xs text-slate-500">{formatDocumentHint()}</p>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">PIN</label>
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  className="input-field"
                  placeholder="Tu PIN personal"
                />
                <div className="mt-1.5 text-right">
                  <Link
                    href="/estudiante/login/recuperar"
                    className="text-sm text-[var(--primary)] hover:underline"
                  >
                    ¿Olvidaste tu PIN?
                  </Link>
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Nuevo PIN</label>
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  minLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  className="input-field"
                  placeholder="Mínimo 4 dígitos"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Confirmar PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value)}
                  className="input-field"
                />
              </div>
            </>
          )}

          {error && (
            <p className="rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[var(--primary)] py-3 font-semibold text-white shadow-md transition hover:bg-[var(--primary-light)] disabled:opacity-50"
          >
            {loading ? "Entrando…" : needsPin ? "Guardar PIN y entrar" : "Entrar al portal"}
          </button>
        </form>

        <Link
          href="/"
          className="mt-6 block text-center text-sm font-medium text-slate-500 hover:text-[var(--primary)]"
        >
          ← Volver al inicio
        </Link>
      </div>
    </main>
  );
}
