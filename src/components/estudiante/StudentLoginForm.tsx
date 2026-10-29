"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandMotionLogo } from "@/components/BrandMotionLogo";
import { storeStudentSessionToken } from "@/components/InAppBrowserHint";
import { LanguageToggle } from "@/components/i18n/LanguageToggle";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { formatDocumentHint } from "@/lib/identity";

export function StudentLoginForm() {
  const router = useRouter();
  const { t } = useLanguage();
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
        setError(t("login.pinTooShort"));
        setLoading(false);
        return;
      }
      if (newPin !== confirmPin) {
        setError(t("login.pinMismatch"));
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
      setError(data.error ?? t("login.loginFailed"));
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

      <div className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6">
        <LanguageToggle variant="onDark" />
      </div>

      <div className="relative w-full max-w-md animate-page-in rounded-3xl border border-white/20 bg-white/95 p-8 shadow-[var(--shadow-modal)] backdrop-blur-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandMotionLogo size={176} className="mb-5" />
          <h1 className="text-xl font-bold text-[var(--primary-dark)]">{t("login.studentTitle")}</h1>
          {needsPin && fullName ? (
            <p className="mt-3 text-sm text-slate-600">
              {t("login.setPinWelcome", { name: fullName })}
            </p>
          ) : (
            <p className="mt-3 text-sm text-slate-500">{t("login.studentEnterHint")}</p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!needsPin ? (
            <>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  {t("login.studentDocLabel")}
                </label>
                <input
                  type="text"
                  required
                  value={ci}
                  onChange={(e) => setCi(e.target.value.toUpperCase())}
                  className="input-field"
                  placeholder={t("login.studentDocPlaceholder")}
                  autoComplete="username"
                  title={formatDocumentHint()}
                />
                <p className="mt-1 text-xs text-slate-500">{formatDocumentHint()}</p>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  {t("login.pin")}
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  className="input-field"
                  placeholder={t("login.pinPlaceholder")}
                />
                <div className="mt-1.5 text-right">
                  <Link
                    href="/estudiante/login/recuperar"
                    className="text-sm text-[var(--primary)] hover:underline"
                  >
                    {t("login.forgotPin")}
                  </Link>
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  {t("login.newPin")}
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  minLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  className="input-field"
                  placeholder="4+"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  {t("login.confirmPin")}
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
            {loading ? t("login.signingIn") : t("login.signIn")}
          </button>
        </form>

        <Link
          href="/"
          className="mt-6 block text-center text-sm font-medium text-slate-500 hover:text-[var(--primary)]"
        >
          {t("login.backHome")}
        </Link>
      </div>
    </main>
  );
}
