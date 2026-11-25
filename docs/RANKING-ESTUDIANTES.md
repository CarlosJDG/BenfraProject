# Ranking de estudiantes — especificación definitiva

Estado: **en producción** (aprobado Carlos 28 oct 2026; ajuste Julio 24 nov 2026).

Última actualización: 24 nov 2026.

---

## Objetivo

Bloque visible en el consolidado de **estudiante**, **profesor** y **director**, embebido debajo de **Resumen académico** (estudiante) / zona equivalente del consolidado (profesor/director).

Muestra el **Top 10 por nivel** (Carlos 28 oct 2026; antes Top 5): nota del **nivel más alto** con score, no el promedio de todos los niveles.

Por fila: **nombre completo**, **nivel**, **promedio** (nota de ese nivel).

**Director — institución:** lista completa (sin filtro 90% / Top 10), paginada **de 5 en 5** (Julio nov 2026).

---

## Cálculo

- Por estudiante: se toma la nota del **nivel más alto** registrado (Top 10 **por nivel**, no promedio de todos los niveles).
- **Nivel mostrado:** si el alumno ya está matriculado en un grupo de nivel superior al de su última nota, se muestra el **nivel del grupo activo** (matrícula), conservando la nota del nivel más alto con score.
- Orden: **mayor nota de ese nivel** → empate: nivel más alto → nombre.
- Solo nota **≥ 90 y ≤ 100** (Top 10 / Records). Vista institución: todas las notas 0–100.
- Medallas: 1 oro, 2 plata, 3 bronce, 4–10 navy.

---

## Calendario

- **Tablero en vivo** = **mes Caracas actual** (ej. 24 nov 2026 → November 2026). Se recalcula al abrir el portal con récord académico + matrícula.
- **Historial / cron día 1** = cierra el **mes anterior** (Vercel Cron `0 4 1 * *` UTC ≈ 00:00 America/Caracas).
- Etiqueta: **`November 2026`** / **`Noviembre 2026`** vía i18n de periodo (`formatRankingPeriodLabel`).

### Historial (director)

- Se **reconstruye** desde `reports` + `report_entries` enviados (`submitted_at`), agrupados por mes Caracas.
- Cada mes cerrado con calificaciones genera un snapshot Top 10 en `ranking_periods` / `ranking_entries`.
- El mes en curso se publica en vivo al abrir el portal.

---

## Permisos

| Rol | Ranking | Historial |
|-----|---------|-----------|
| Director | Sí (institución, 5 en 5) | Sí |
| Profesor | Sí (Top 10) | No |
| Estudiante | Sí (Top 10) | No |

---

## Qué debe correr Carlos

1. Supabase → SQL Editor → pegar y ejecutar `supabase/migrations/025_student_rankings.sql` (+ `026_ranking_top10.sql` si aplica)
2. Vercel → Environment Variables → `CRON_SECRET` (string secreto) si aún no existe
3. Tras el push, el tablero muestra el mes en curso; el cron cierra el mes anterior el día 1

---

## Archivos clave

- `supabase/migrations/025_student_rankings.sql`
- `supabase/migrations/026_ranking_top10.sql`
- `src/lib/student-ranking.ts`
- `src/components/ranking/StudentRankingPanel.tsx`
- `src/app/api/cron/publish-ranking/route.ts`
- `vercel.json`
