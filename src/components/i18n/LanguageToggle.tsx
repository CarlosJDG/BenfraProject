"use client";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import type { Locale } from "@/lib/i18n/types";

export function LanguageToggle({
  variant = "onDark",
}: {
  /** onDark: login/home navy backgrounds. onLight: light surfaces. */
  variant?: "onDark" | "onLight";
}) {
  const { locale, setLocale, t } = useLanguage();

  const shell =
    variant === "onDark"
      ? "border-white/25 bg-white/12 text-white shadow-[0_4px_16px_rgba(15,23,42,0.18)] backdrop-blur-md"
      : "border-slate-200 bg-white/90 text-[var(--primary-dark)] shadow-sm backdrop-blur-md";

  function pill(active: boolean, onDark: boolean) {
    if (active) {
      return onDark
        ? "bg-white text-[var(--primary-dark)]"
        : "bg-[var(--primary)] text-white";
    }
    return onDark ? "text-white/75 hover:text-white" : "text-slate-500 hover:text-[var(--primary)]";
  }

  function select(next: Locale) {
    if (next === locale) return;
    setLocale(next);
    // Refresh RSC trees that read the cookie on the server.
    window.location.reload();
  }

  const onDark = variant === "onDark";

  return (
    <div
      className={`inline-flex items-center rounded-full border p-1 ${shell}`}
      role="group"
      aria-label={t("lang.switch")}
    >
      <button
        type="button"
        onClick={() => select("en")}
        className={`min-w-[2.5rem] rounded-full px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] transition ${pill(
          locale === "en",
          onDark
        )}`}
        aria-pressed={locale === "en"}
      >
        {t("lang.eng")}
      </button>
      <button
        type="button"
        onClick={() => select("es")}
        className={`min-w-[2.5rem] rounded-full px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] transition ${pill(
          locale === "es",
          onDark
        )}`}
        aria-pressed={locale === "es"}
      >
        {t("lang.esp")}
      </button>
    </div>
  );
}
