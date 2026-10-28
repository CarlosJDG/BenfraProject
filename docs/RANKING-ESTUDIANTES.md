# Ranking de estudiantes — especificación definitiva

Estado: **en implementación** (aprobado Carlos 28 oct 2026; mockups escritorio/móvil OK).

Última actualización: 28 oct 2026.

---

## Objetivo

Bloque visible en el consolidado de **estudiante**, **profesor** y **director**, embebido debajo de **Resumen académico** (estudiante) / zona equivalente del consolidado (profesor/director).

Muestra el **Top 10 por nivel** (Carlos 28 oct 2026; antes Top 5): nota del **nivel más alto** con score, no el promedio de todos los niveles.

Por fila: **nombre completo**, **nivel**, **promedio** (nota de ese nivel).

---

## Cálculo

- Por estudiante: se toma la nota del **nivel más alto** registrado (Top 10 **por nivel**, no promedio de todos los niveles).
- Orden: **mayor nota de ese nivel** → empate: nivel más alto → nombre.
- Solo nota **≥ 90 y ≤ 100**.
- Medallas: 1 oro, 2 plata, 3 bronce, 4–10 navy.

---

## Calendario

- Publicación día **1 a las 00:00** America/Caracas (cron Vercel `0 4 1 * *` UTC).
- Periodo mostrado = **mes anterior** (ej. 28 oct → Septiembre 2026).
- Etiqueta: **`Septiembre 2026`** (nunca “Septiembre 26”, ni “Cierre mensual” como título).

### Historial (director)

- Se **reconstruye** desde `reports` + `report_entries` enviados (`submitted_at`), agrupados por mes Caracas.
- Cada mes con calificaciones genera un snapshot Top 10 en `ranking_periods` / `ranking_entries`.
- Al abrir el portal director (o el historial) se hace backfill automático de meses faltantes.

---

## Permisos

| Rol | Ranking | Historial |
|-----|---------|-----------|
| Director | Sí | Sí |
| Profesor | Sí | No |
| Estudiante | Sí | No |

---

## Qué debe correr Carlos

1. Supabase → SQL Editor → pegar y ejecutar `supabase/migrations/025_student_rankings.sql`
2. Vercel → Environment Variables → `CRON_SECRET` (string secreto) si aún no existe
3. Tras el push, el cron publicará el día 1; hasta entonces el portal hace **lazy publish** al cargar

---

## Archivos clave

- `supabase/migrations/025_student_rankings.sql`
- `src/lib/student-ranking.ts`
- `src/components/ranking/StudentRankingPanel.tsx`
- `src/app/api/cron/publish-ranking/route.ts`
- `vercel.json`
