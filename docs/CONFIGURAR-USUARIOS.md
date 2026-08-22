# Configurar usuarios

Solo se crea el **director**. Los profesores los crea él desde la app.

---

## Paso 1 — Tablas en Supabase

Ejecuta en **SQL Editor** (si aún no lo hiciste):

1. `supabase/migrations/001_schema.sql`
2. `supabase/migrations/002_grants.sql`
3. `supabase/migrations/004_drop_auth_trigger.sql`
4. `supabase/migrations/016_consolidated_pending.sql` (WhatsApp, portal estudiante, etc.)
5. `supabase/migrations/017_conversational.sql` (clases conversacionales)

---

## Paso 2 — `.env.local`

Necesitas `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY`
(Supabase → Project Settings → API → **service_role** → Reveal).

---

## Paso 3 — Crear solo al director

Edita en `scripts/setup-users.mjs` el bloque `DIRECTOR` si Julio usa **otro correo** (Gmail, etc.):

```js
const DIRECTOR = {
  email: "Benfraenglish@gmail.com",  // ← cambia aquí
  password: "BenfraDirector2026!",
  full_name: "Julio César Delgado Medina",
  role: "director",
};
```

Luego:

```bash
npm run setup:users
```

Eso **borra** usuarios demo (`director@benfra.edu`, `profesor@benfra.edu` y otros) y deja solo a Julio.

### Credenciales actuales

| Rol | Correo | Contraseña |
|-----|--------|------------|
| Director | `Benfraenglish@gmail.com` | `BenfraDirector2026!` |

Login: [http://localhost:3000/login](http://localhost:3000/login)

---

## Cómo crea profesores el director

1. Entra con el correo del director.
2. Menú **Profesores**.
3. Alta con **nombre + correo + contraseña** (mín. 8 caracteres).
4. El profesor entra en `/login` con ese correo.

No hace falta crear profesores en el panel de Supabase.

---

## ¿Puede usar su Gmail?

Sí. Pon su correo real en `DIRECTOR.email` (ej. `benfraenglish@gmail.com` o el Gmail personal) y ejecuta otra vez `npm run setup:users`.
