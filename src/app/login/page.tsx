"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BrandMotionLogo } from "@/components/BrandMotionLogo";
import { InAppBrowserHint } from "@/components/InAppBrowserHint";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError("Correo o contraseña incorrectos.");
      setLoading(false);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", user.id)
        .single();

      if (profile && profile.is_active === false) {
        await supabase.auth.signOut();
        setError("Tu cuenta ya no está activa. Contacta al director.");
        setLoading(false);
        return;
      }

      router.push(profile?.role === "director" ? "/director" : "/profesor");
      router.refresh();
    }
    setLoading(false);
  }

  return (
    <main className="relative flex min-h-[100dvh] items-center justify-center overflow-x-hidden px-4 py-10">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[var(--primary-dark)] via-[var(--primary)] to-slate-800" />
      <div className="pointer-events-none absolute -left-24 top-20 h-64 w-64 rounded-full bg-white/5 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-10 h-72 w-72 rounded-full bg-[var(--accent)]/20 blur-3xl" />

      <div className="relative w-full max-w-md animate-page-in rounded-3xl border border-white/20 bg-white/95 p-8 shadow-[var(--shadow-modal)] backdrop-blur-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandMotionLogo size={176} className="mb-5" />
          <h1 className="text-xl font-bold leading-tight text-[var(--primary-dark)]">
            Centro Educativo Benjamin Franklin
          </h1>
          <p className="mt-4 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Portal del personal
          </p>
          <p className="mt-1 text-xs text-slate-400">Director y profesores</p>
        </div>

        <InAppBrowserHint />

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Correo electrónico
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              placeholder="Benfraenglish@gmail.com"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Contraseña</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
            />
            <div className="mt-1.5 text-right">
              <Link
                href="/login/recuperar?rol=teacher"
                className="text-sm text-[var(--primary)] hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>
          </div>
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
            {loading ? "Entrando…" : "Entrar"}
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
