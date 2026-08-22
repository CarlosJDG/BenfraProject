/** Traduce errores comunes de Supabase/PostgREST al español */
export function friendlyDbError(message: string): string {
  const m = message.toLowerCase();

  if (m.includes("phone_whatsapp") && (m.includes("schema cache") || m.includes("column"))) {
    return "Falta la columna phone_whatsapp en la base de datos. Ejecuta en Supabase el archivo supabase/migrations/016_consolidated_pending.sql";
  }
  if (m.includes("student_portal") && (m.includes("does not exist") || m.includes("schema cache"))) {
    return "Falta la tabla student_portal. Ejecuta en Supabase supabase/migrations/016_consolidated_pending.sql";
  }
  if (m.includes("share_token") && (m.includes("schema cache") || m.includes("column"))) {
    return "Faltan columnas de WhatsApp/PDF compartido. Ejecuta supabase/migrations/016_consolidated_pending.sql en Supabase.";
  }
  if (m.includes("schema") && m.includes("does not exist")) {
    return "La base de datos no tiene las tablas actualizadas. Ejecuta las migraciones 012–016 en Supabase → SQL Editor.";
  }

  return message;
}

export function isSchemaMigrationError(message: string): boolean {
  const m = message.toLowerCase();
  return (
    m.includes("schema cache") ||
    m.includes("does not exist") ||
    (m.includes("column") && m.includes("could not find"))
  );
}
