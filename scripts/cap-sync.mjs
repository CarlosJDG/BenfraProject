/**
 * Sincroniza Capacitor usando la URL de producción de .env.local
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dirname, "..");
const envPath = resolve(root, ".env.local");

function loadEnvFile(path) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnvFile(envPath);

const PRODUCTION_DEFAULT = "https://benfraenglish.vercel.app";
const fromEnv =
  process.env.CAPACITOR_SERVER_URL ||
  (process.env.NEXT_PUBLIC_APP_URL?.includes("localhost")
    ? null
    : process.env.NEXT_PUBLIC_APP_URL);

process.env.CAPACITOR_SERVER_URL = (fromEnv || PRODUCTION_DEFAULT).replace(/\/$/, "");
console.log(`CAPACITOR_SERVER_URL=${process.env.CAPACITOR_SERVER_URL}`);

const result = spawnSync("npx", ["cap", "sync", "android"], {
  cwd: root,
  stdio: "inherit",
  shell: true,
  env: process.env,
});

process.exit(result.status ?? 1);
