import type { CapacitorConfig } from "@capacitor/cli";

/**
 * APK = WebView que carga la app desplegada en Vercel.
 * Así funcionan login, APIs y PDFs sin empaquetar Next.js dentro del APK.
 *
 * Antes de `npm run cap:sync`, define la URL pública:
 *   set CAPACITOR_SERVER_URL=https://tu-app.vercel.app   (Windows)
 *   export CAPACITOR_SERVER_URL=https://tu-app.vercel.app (Mac/Linux)
 * O usa el mismo valor que NEXT_PUBLIC_APP_URL en .env.local
 */
const serverUrl =
  process.env.CAPACITOR_SERVER_URL ??
  process.env.NEXT_PUBLIC_APP_URL ??
  "https://benfraenglish.vercel.app";

const config: CapacitorConfig = {
  appId: "com.benfraenglish.app",
  appName: "BenfraEnglish",
  webDir: "capacitor-www",
  server: {
    url: serverUrl.replace(/\/$/, ""),
    cleartext: false,
    androidScheme: "https",
  },
  android: {
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: "#1e3a5f",
      showSpinner: false,
    },
    StatusBar: {
      style: "LIGHT",
      backgroundColor: "#1e3a5f",
    },
  },
};

export default config;
