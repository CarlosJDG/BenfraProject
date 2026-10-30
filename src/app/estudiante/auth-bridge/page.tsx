"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  clearStudentSessionToken,
  readStudentSessionToken,
} from "@/components/InAppBrowserHint";
import { useLanguage } from "@/components/i18n/LanguageProvider";

/** Session bridge for Safari / WhatsApp on iOS (restricted cookies in WebView). */
export default function EstudianteAuthBridgePage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function sync() {
      const token = readStudentSessionToken();
      if (token) {
        const res = await fetch("/api/estudiante/session/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ token }),
        });

        clearStudentSessionToken();

        if (!res.ok) {
          const data = await res.json();
          setError(data.error ?? t("sweep.loginFailed"));
          return;
        }
      }

      router.replace("/estudiante");
      router.refresh();
    }

    void sync();
  }, [router, t]);

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-slate-50 px-4">
      <div className="text-center text-sm text-slate-600">
        {error ? (
          <>
            <p className="font-medium text-red-600">{error}</p>
            <a href="/estudiante/login" className="mt-3 inline-block text-[var(--primary)] underline">
              {t("sweep.backLogin")}
            </a>
          </>
        ) : (
          <p>{t("sweep.enteringPortal")}</p>
        )}
      </div>
    </main>
  );
}
