import { translate, type MessageKey } from "@/lib/i18n/dictionaries";
import { getServerLocale } from "@/lib/i18n/locale";

export async function getT() {
  const locale = await getServerLocale();
  return (key: MessageKey, vars?: Record<string, string | number>) =>
    translate(locale, key, vars);
}
