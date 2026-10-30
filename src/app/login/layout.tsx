import type { Metadata } from "next";
import { getT } from "@/lib/i18n/get-t";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("sweep.loginMetaTitle") };
}

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
