# Ranking de estudiantes — especificación definitiva

Estado: **en implementación** (aprobado Carlos 28 oct 2026; mockups escritorio/móvil OK).

Última actualización: 28 oct 2026.

---

## Objetivo

Bloque visible en el consolidado de **estudiante**, **profesor** y **director**, embebido debajo de **Resumen académico** (estudiante) / zona equivalente del consolidado (profesor/director).

Muestra el **Top 5** según el **promedio general** (todos los `student_level_scores` del CI).

Por fila: **nombre completo**, **nivel** (nivel más alto con nota), **promedio**.

---

## Cálculo

- Promedio de `score_percent` por `ci_normalized`.
- Solo promedio **≥ 90 y ≤ 100**.
- Top 5; empate → orden alfabético por nombre.
- Medallas: 1 oro, 2 plata, 3 bronce, 4–5 navy.

---

## Calendario

- Publicación día **1 a las 00:00** America/Caracas (cron Vercel `0 4 1 * *` UTC).
- Periodo mostrado = **mes anterior** (ej. 28 oct → Septiembre 2026).
- Etiqueta: **`Septiembre 2026`** (nunca “Septiembre 26”, ni “Cierre mensual” como título).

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
