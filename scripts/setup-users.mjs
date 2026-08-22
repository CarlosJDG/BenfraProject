/**
 * Configura SOLO el usuario director (limpia demos).
 *
 * Uso:
 *   1. Edita DIRECTOR abajo (correo real de Julio)
 *   2. npm run setup:users
 *
 * El director crea después a los profesores desde la app:
 *   Dirección → Profesores → Nuevo profesor
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

function loadEnvLocal() {
  const envPath = resolve(root, ".env.local");
  if (!existsSync(envPath)) return {};
  const lines = readFileSync(envPath, "utf8").split("\n");
  const env = {};
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return env;
}

const env = { ...loadEnvLocal(), ...process.env };
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!existsSync(resolve(root, ".env.local"))) {
  console.error("\n❌ Falta .env.local — copia .env.example y completa las claves.\n");
  process.exit(1);
}

if (!url || !serviceKey || serviceKey === "your_service_role_key_here") {
  console.error(`
❌ Faltan variables en .env.local:

   NEXT_PUBLIC_SUPABASE_URL=https://....supabase.co
   SUPABASE_SERVICE_ROLE_KEY=eyJ...   ← Supabase → Settings → API → service_role
`);
  process.exit(1);
}

// ─── DIRECTOR (edita el correo si Julio usa Gmail u otro) ─────────────
const DIRECTOR = {
  email: "Benfraenglish@gmail.com",
  password: "BenfraDirector2026!",
  full_name: "Julio César Delgado Medina",
  role: "director",
};
// ─────────────────────────────────────────────────────────────────────

const DEMO_EMAILS = new Set([
  "director@benfra.edu",
  "profesor@benfra.edu",
]);

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function checkSchema() {
  const { error } = await supabase.from("profiles").select("id").limit(1);
  if (!error) return;
  const missing =
    error.code === "42P01" ||
    error.message?.includes("does not exist") ||
    error.message?.includes("schema cache");
  if (missing) {
    console.error("\n❌ Ejecuta primero supabase/migrations/001_schema.sql en Supabase.\n");
    process.exit(1);
  }
  throw error;
}

async function listAllUsers() {
  const { data, error } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  return data.users ?? [];
}

async function deleteUserCascade(userId, email) {
  // Cursos del profesor/director → alumnos e informes vinculados se limpian por cascade donde aplica
  const { data: courses } = await supabase.from("courses").select("id").eq("teacher_id", userId);
  const courseIds = (courses ?? []).map((c) => c.id);

  if (courseIds.length) {
    const { data: reports } = await supabase.from("reports").select("id").in("course_id", courseIds);
    const reportIds = (reports ?? []).map((r) => r.id);
    if (reportIds.length) {
      await supabase.from("report_entries").delete().in("report_id", reportIds);
      await supabase.from("reports").delete().in("id", reportIds);
    }
    await supabase.from("students").delete().in("course_id", courseIds);
    await supabase.from("courses").delete().in("id", courseIds);
  }

  await supabase.from("profiles").delete().eq("id", userId);
  const { error } = await supabase.auth.admin.deleteUser(userId);
  if (error) throw error;
  console.log(`🗑 Eliminado: ${email}`);
}

async function wipeOtherUsers(keepEmail) {
  const users = await listAllUsers();
  for (const u of users) {
    const email = (u.email ?? "").toLowerCase();
    if (!email) continue;
    if (email === keepEmail.toLowerCase()) continue;
    // Borra demos y cualquier otro (profesores viejos, etc.)
    if (DEMO_EMAILS.has(email) || email !== keepEmail.toLowerCase()) {
      await deleteUserCascade(u.id, email);
    }
  }
}

async function upsertDirector() {
  const { email, password, full_name, role } = DIRECTOR;
  const users = await listAllUsers();
  const existing = users.find((u) => u.email?.toLowerCase() === email.toLowerCase());

  if (existing) {
    await supabase.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
      user_metadata: { full_name, role },
    });
    await supabase.from("profiles").upsert(
      { id: existing.id, full_name, role, is_active: true },
      { onConflict: "id" }
    );
    console.log(`↻ Actualizado director: ${email}`);
    return existing.id;
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name, role },
  });

  if (error) {
    if (error.message?.includes("Database error creating new user")) {
      throw new Error(
        "Database error — ejecuta supabase/migrations/004_drop_auth_trigger.sql y reintenta."
      );
    }
    throw error;
  }

  await supabase.from("profiles").upsert(
    { id: data.user.id, full_name, role, is_active: true },
    { onConflict: "id" }
  );
  console.log(`✓ Creado director: ${email}`);
  return data.user.id;
}

async function main() {
  console.log("\n🎓 Benfra — Solo director (limpia usuarios demo)\n");
  await checkSchema();

  console.log("1) Eliminando otros usuarios (demos / profesores)…");
  await wipeOtherUsers(DIRECTOR.email);

  console.log("2) Creando / actualizando director…");
  await upsertDirector();

  // Por si quedó un perfil huérfano de demos
  const { data: leftover } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .neq("full_name", DIRECTOR.full_name);

  if (leftover?.length) {
    for (const p of leftover) {
      await deleteUserCascade(p.id, `${p.full_name} (${p.role})`);
    }
  }

  console.log(`
✅ Listo. Solo queda el director.

   Nombre:     ${DIRECTOR.full_name}
   Correo:     ${DIRECTOR.email}
   Contraseña: ${DIRECTOR.password}

   Login: http://localhost:3000/login

   Los profesores los crea Julio en la app:
   Dirección → Profesores → agregar nombre + correo + contraseña

   ¿Julio usa Gmail u otro correo?
   Edita DIRECTOR.email en scripts/setup-users.mjs y vuelve a ejecutar:
   npm run setup:users
`);
}

main().catch((err) => {
  console.error("\n❌ Error:", err.message ?? err);
  process.exit(1);
});
