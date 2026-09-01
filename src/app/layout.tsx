import type { Metadata, Viewport } from "next";
import { Geist, Dancing_Script } from "next/font/google";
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
  title: "BenfraEnglish — Centro Educativo Benjamin Franklin",
  description: "Dashboard académico de inglés para profesores y dirección",
  manifest: "/manifest.json",
  applicationName: "BenfraEnglish",
  appleWebApp: {
    capable: true,
    title: "BenfraEnglish",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={`${geistSans.variable} ${dancingScript.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
