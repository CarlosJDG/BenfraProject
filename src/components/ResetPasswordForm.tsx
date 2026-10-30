"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BrandMotionLogo } from "@/components/BrandMotionLogo";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { createClient } from "@/lib/supabase/client";

export function ResetPasswordForm() {
  const router = useRouter();
  const supabase = createClient();
  const { t } = useLanguage();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError(t("sweep.passwordTooShort"));
      return;
    }
    if (password !== confirm) {
      setError(t("sweep.passwordMismatch"));
      return;
    }

    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setError(t("sweep.passwordUpdateError"));
      setLoading(false);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profile?.role === "director") {
        router.push("/director");
        router.refresh();
        return;
      }
      if (profile?.role === "teacher") {
        router.push("/profesor");
        router.refresh();
        return;
      }
    }

    router.push("/");
    router.refresh();
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[var(--primary-dark)] via-[var(--primary)] to-slate-800" />
      <div className="relative w-full max-w-md animate-page-in rounded-3xl border border-white/20 bg-white/95 p-8 shadow-[var(--shadow-modal)] backdrop-blur-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandMotionLogo size={176} className="mb-5" />
          <h1 className="text-xl font-bold text-[var(--primary-dark)]">
            {t("sweep.newPasswordTitle")}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              {t("sweep.newPassword")}
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
              autoComplete="new-password"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              {t("sweep.confirmPassword")}
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="input-field"
              autoComplete="new-password"
            />
          </div>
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
            {loading ? t("common.saving") : t("sweep.savePassword")}
          </button>
        </form>

        <Link
          href="/"
          className="mt-6 block text-center text-sm font-medium text-slate-500 hover:text-[var(--primary)]"
        >
          {t("sweep.backHome")}
        </Link>
      </div>
    </main>
  );
}
