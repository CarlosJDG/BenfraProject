import type { Metadata, Viewport } from "next";
import { Geist, Dancing_Script } from "next/font/google";
import { I18nRoot } from "@/components/i18n/I18nRoot";
import { getServerLocale } from "@/lib/i18n/locale";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const dancingScript = Dancing_Script({
  variable: "--font-script",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1e3a5f",
};

export const metadata: Metadata = {
  title: "BenfraEnglish — Benjamin Franklin Educational Center",
  description: "English academic dashboard for teachers and academic direction",
  manifest: "/manifest.json",
  applicationName: "BenfraEnglish",
  appleWebApp: {
    capable: true,
    title: "BenfraEnglish",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getServerLocale();
  return (
    <html lang={locale === "es" ? "es" : "en"}>
      <body className={`${geistSans.variable} ${dancingScript.variable} antialiased`}>
        <I18nRoot>{children}</I18nRoot>
      </body>
    </html>
  );
}
