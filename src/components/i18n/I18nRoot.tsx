import { LanguageProvider } from "@/components/i18n/LanguageProvider";
import { getServerLocale } from "@/lib/i18n/locale";

export async function I18nRoot({ children }: { children: React.ReactNode }) {
  const locale = await getServerLocale();
  return <LanguageProvider initialLocale={locale}>{children}</LanguageProvider>;
}
