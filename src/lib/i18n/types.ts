export type Locale = "en" | "es";

export const LOCALE_COOKIE = "benfra_locale";
export const DEFAULT_LOCALE: Locale = "en";

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "en" || value === "es";
}
