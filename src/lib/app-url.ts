/** URL pública de producción (enlaces WhatsApp, correos, compartir). */
export const PRODUCTION_APP_URL = "https://benfraenglish.vercel.app";

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/$/, "");
}

function isLocalUrl(url: string): boolean {
  return /localhost|127\.0\.0\.1/i.test(url);
}

/**
 * URL base para enlaces que reciben usuarios externos (WhatsApp, email, PDF compartido).
 * Nunca devuelve localhost: si pruebas en local, los mensajes apuntan a producción.
 */
export function getAppUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (fromEnv && !isLocalUrl(fromEnv)) {
    return normalizeBaseUrl(fromEnv);
  }

  if (typeof window !== "undefined") {
    const origin = window.location.origin;
    if (!isLocalUrl(origin)) {
      return normalizeBaseUrl(origin);
    }
  }

  if (process.env.VERCEL_URL) {
    return normalizeBaseUrl(`https://${process.env.VERCEL_URL}`);
  }

  return PRODUCTION_APP_URL;
}

/** @deprecated Usa getAppUrl */
export function getAppBaseUrl(): string {
  return getAppUrl();
}
