"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { BrandMotionLogo } from "@/components/BrandMotionLogo";
import { requestStaffPasswordReset } from "@/app/login/recuperar/actions";

type StaffRole = "director" | "teacher";

const META: Record<
  StaffRole,
  { title: string; badge: string; loginHref: string; loginLabel: string }
> = {
  director: {
    title: "Recuperar contraseña",
    badge: "Dirección académica",
    loginHref: "/login/director",
    loginLabel: "Volver al login de dirección",
  },
  teacher: {
    title: "Recuperar contraseña",
    badge: "Profesores",
    loginHref: "/login/profesor",
    loginLabel: "Volver al login docente",
  },
};

export function StaffRecoverPasswordForm({ role }: { role: StaffRole }) {
  const meta = META[role];
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const formData = new FormData(e.currentTarget);

    startTransition(() => {
      void (async () => {
        try {
          const result = await requestStaffPasswordReset(null, formData);

          if (result && "success" in result) {
            setSuccess(result.success);
            return;
          }

          if (result && "error" in result) {
            setError(result.error);
          }
        } catch {
          setError("No se pudo enviar el correo. Intenta de nuevo.");
        }
      })();
    });
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[var(--primary-dark)] via-[var(--primary)] to-slate-800" />
      <div className="relative w-full max-w-md animate-page-in rounded-3xl border border-white/20 bg-white/95 p-8 shadow-[var(--shadow-modal)] backdrop-blur-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandMotionLogo size={176} className="mb-5" />
          <span className="rounded-full bg-[var(--primary)]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--primary)]">
            {meta.badge}
          </span>
          <h1 className="mt-3 text-xl font-bold text-[var(--primary-dark)]">{meta.title}</h1>
        </div>

        {success ? (
          <div className="space-y-4">
            <p className="rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
              {success}
            </p>
            <Link
              href={meta.loginHref}
              className="block w-full rounded-xl bg-[var(--primary)] py-3 text-center font-semibold text-white shadow-md"
            >
              Ir al login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input type="hidden" name="role" value={role} />
            <p className="text-sm text-slate-600">
              Ingresa el correo de tu cuenta. Te enviaremos un enlace para crear una contraseña
              nueva.
            </p>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Correo electrónico
              </label>
              <input
                type="email"
                name="email"
                required
                className="input-field"
                placeholder="tu@correo.com"
                autoComplete="email"
              />
            </div>
            {error ? (
              <p className="rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={pending}
              className="w-full rounded-xl bg-[var(--primary)] py-3 font-semibold text-white shadow-md transition hover:bg-[var(--primary-light)] disabled:opacity-50"
            >
              {pending ? "Enviando…" : "Enviar enlace"}
            </button>
          </form>
        )}

        <div className="mt-6 flex flex-col items-center gap-2 text-sm">
          <Link href={meta.loginHref} className="font-medium text-[var(--primary)] hover:underline">
            ← {meta.loginLabel}
          </Link>
          <Link href="/" className="text-slate-500 hover:text-[var(--primary)]">
            Inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
