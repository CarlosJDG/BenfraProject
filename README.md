# BenfraProject — Dashboard Academia de Inglés

Centro Educativo **Benjamin Franklin** — informes de nivel, calificaciones y consolidado para profesores y dirección.

## Stack

- **Frontend:** Next.js 15 + React + Tailwind CSS
- **Backend / DB / Auth:** Supabase (PostgreSQL + RLS)
- **Deploy web:** Vercel
- **APK Android:** Capacitor — ver [docs/APK.md](docs/APK.md)

## Requisitos

- Node.js 20+
- Cuenta Supabase (proyecto `BenfraProject`)
- Cuenta GitHub

## Configuración inicial

### 1. Base de datos en Supabase

1. Abre [Supabase Dashboard](https://supabase.com/dashboard) → **BenfraProject**
2. Ve a **SQL Editor** → **New query**
3. Copia y ejecuta el contenido de `supabase/migrations/001_schema.sql`
4. Verifica en **Table Editor** que existan las tablas: `profiles`, `levels`, `courses`, `students`, `reports`, `report_entries`

### 2. Crear usuarios (automático)

Sigue la guía **[docs/CONFIGURAR-USUARIOS.md](docs/CONFIGURAR-USUARIOS.md)** — solo 3 pasos:

1. Ejecutar `001_schema.sql` en Supabase (si no lo hiciste en el paso 1)
2. Copiar `SUPABASE_SERVICE_ROLE_KEY` a `.env.local`
3. `npm run setup:users`

El script crea director, profesor, curso demo y estudiantes de prueba.

### 3. Variables de entorno

Copia `.env.example` a `.env.local` y completa:

```
NEXT_PUBLIC_SUPABASE_URL=https://rkkhhvcgqtvsrlzafuoy.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_publishable_key
```

### 4. Instalar y ejecutar

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000)

## Roles y permisos

| Rol | Puede hacer |
|-----|-------------|
| **Profesor** | Crear informes, guardar borrador, **enviar** (queda bloqueado) |
| **Director** | Ver todos los informes, **editar** informes enviados, KPIs |

La seguridad se aplica en Supabase con **Row Level Security (RLS)**.

## Formulario de calificaciones

Basado en los PDFs de refereencia (`docs/reference/`):

- Asistencia clases 01–12
- Desempeño en clase (10 pts) + Oral (90 pts) + Escrito (100 pts)
- **Level Score %** = (CLASS + ORAL + WRITTEN) ÷ 2 — ej. 90+10+90 = 190 ÷ 2 = 95%
- Estado: Aprobado / En riesgo / Reprobado (según umbral del nivel)

## Despliegue en Vercel

1. Sube el repo a GitHub
2. Importa en [vercel.com](https://vercel.com)
3. Añade las variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy

## APK Android

Ver guía completa: **[docs/APK.md](docs/APK.md)**

```bash
npm run cap:sync
npm run apk:debug
```

APK generado: `android/app/build/outputs/apk/debug/BenfraEnglish.apk`

## Próximos pasos

- [ ] Exportación Excel / PDF
- [x] Capacitor → APK Android
- [ ] Panel director: alta de cursos y estudiantes desde la UI

## Referencia

Repositorio: https://github.com/CarlosJDG/BenfraProject.git
