/** Detecta navegador embebido (WhatsApp, Instagram, Facebook) en iOS/Android. */
export function isInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;

  const ua = navigator.userAgent || "";
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);

  const inAppPatterns = [
    /WhatsApp/i,
    /FBAN|FBAV/i,
    /Instagram/i,
    /Line\//i,
    /Twitter/i,
    /LinkedInApp/i,
  ];

  if (inAppPatterns.some((p) => p.test(ua))) return true;

  // Safari en iOS incluye "Safari" en el UA; WebViews internos suelen no.
  if (isIOS && !/Safari/i.test(ua) && /AppleWebKit/i.test(ua)) return true;

  // WebView genérico Android (sin Chrome completo).
  if (isAndroid && /wv\)/i.test(ua)) return true;

  return false;
}

export function isIOSSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /iPhone|iPad|iPod/i.test(ua) && /Safari/i.test(ua) && !isInAppBrowser();
}

/** Muestra aviso para abrir en Safari/Chrome cuando la sesión puede fallar. */
export function shouldSuggestExternalBrowser(): boolean {
  return isInAppBrowser();
}

export function externalBrowserHint(): "safari" | "chrome" | "browser" {
  if (typeof navigator === "undefined") return "browser";
  if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) return "safari";
  if (/Android/i.test(navigator.userAgent)) return "chrome";
  return "browser";
}
