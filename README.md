# BenfraProject — Dashboard Academia de Inglés

Centro Educativo **Benjamin Franklin** — informes de nivel, calificaciones y consolidado para profesores y dirección.

**Versión oficial:** `1.0.0` (agosto 2026)  
**Producción:** https://benfraenglish.vercel.app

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
3. Ejecuta las migraciones en `supabase/migrations/` **en orden numérico** (001 → 022)
4. Verifica en **Table Editor** las tablas: `profiles`, `levels`, `courses`, `students`, `reports`, `report_entries`, `student_portal`

### 2. Crear usuarios (automático)

Sigue **[docs/CONFIGURAR-USUARIOS.md](docs/CONFIGURAR-USUARIOS.md)**:

1. Ejecutar migraciones en Supabase
2. Copiar `SUPABASE_SERVICE_ROLE_KEY` a `.env.local`
3. `npm run setup:users`

### 3. Variables de entorno

Copia `.env.example` a `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_publishable_key
SUPABASE_SERVICE_ROLE_KEY=tu_service_role_key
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
| **Director** | Ver todos los informes, **editar** informes enviados, grupos, profesores, bloqueo portal estudiante |
| **Estudiante** | Ver informes, constancia, récord académico (cédula + PIN) |

La seguridad se aplica en Supabase con **Row Level Security (RLS)**.

## Formulario de calificaciones

- Asistencia clases 01–12
- Oral Test (3 × 30) + CLASS (10) + WRITTEN (100)
- **Level Score %** = promedio de CLASS, ORAL y WRITTEN
- Estado: Aprobado / En riesgo / Reprobado

## Despliegue en Vercel

1. Push a `main` en GitHub
2. Vercel despliega automáticamente
3. Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`

## APK Android

Ver **[docs/APK.md](docs/APK.md)**

```bash
npm run cap:sync
npm run apk:debug
```

APK: `android/app/build/outputs/apk/debug/BenfraEnglish.apk`  
La app apunta a producción; los cambios web se reflejan al recargar (no requiere nuevo APK salvo cambios nativos).

## Actualizaciones futuras

1. Desarrolla en rama o directamente en `main`
2. Si hay cambios de BD: crea `supabase/migrations/0XX_descripcion.sql` y ejecútalo en Supabase
3. `npm run build` local para verificar
4. Push → Vercel despliega solo
5. Para APK: `npm run cap:sync` + `npm run apk:debug` solo si cambió icono, URL base o permisos nativos

## Referencia

Repositorio: https://github.com/CarlosJDG/BenfraProject.git
