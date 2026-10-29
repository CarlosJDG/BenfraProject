"use client";

import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export function StudentSignOutButton() {
  const router = useRouter();
  const { t } = useLanguage();

  async function handleSignOut() {
    await fetch("/api/estudiante/logout", { method: "POST" });
    router.push("/estudiante/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/90 transition hover:border-white/25 hover:bg-white/10"
    >
      {t("shell.signOut")}
    </button>
  );
}
