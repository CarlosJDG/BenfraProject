"use client";

import { useEffect, useState } from "react";
import {
  externalBrowserHint,
  isInAppBrowser,
  shouldSuggestExternalBrowser,
} from "@/lib/in-app-browser";

const SESSION_STORAGE_KEY = "benfra_student_session_token";

export function storeStudentSessionToken(token: string) {
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, token);
  } catch {
    /* sessionStorage bloqueado en algunos WebViews */
  }
}

export function readStudentSessionToken(): string | null {
  try {
    return sessionStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearStudentSessionToken() {
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    /* noop */
  }
}

/** Aviso cuando la app se abre desde WhatsApp u otro navegador embebido en iOS. */
export function InAppBrowserHint({ loginUrl }: { loginUrl?: string }) {
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setShow(shouldSuggestExternalBrowser());
  }, []);

  if (!show) return null;

  const browser = externalBrowserHint();
  const browserLabel =
    browser === "safari" ? "Safari" : browser === "chrome" ? "Chrome" : "navegador";

  const url =
    loginUrl ??
    (typeof window !== "undefined"
      ? window.location.href
      : "https://benfraenglish.vercel.app/estudiante/login");

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* fallback silencioso */
    }
  }

  return (
    <div
      className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm text-amber-950"
      role="status"
    >
      <p className="font-semibold">Abre en {browserLabel} para usar la plataforma</p>
      <p className="mt-1 text-xs leading-relaxed text-amber-900/90">
        Si entraste desde WhatsApp, el navegador interno puede bloquear el inicio de sesión.
        Pulsa <strong>⋯</strong> arriba a la derecha y elige{" "}
        <strong>Abrir en {browserLabel}</strong>.
      </p>
      <button
        type="button"
        onClick={() => void copyLink()}
        className="mt-2 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
      >
        {copied ? "Enlace copiado" : "Copiar enlace"}
      </button>
    </div>
  );
}

export function isEmbeddedBrowserClient(): boolean {
  return isInAppBrowser();
}
