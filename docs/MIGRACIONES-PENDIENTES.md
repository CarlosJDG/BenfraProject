# Migraciones pendientes en Supabase

Si al crear alumnos ves error de **schema**, o WhatsApp/descargas no funcionan, ejecuta esto:

1. Abre [Supabase Dashboard](https://supabase.com/dashboard) → tu proyecto → **SQL Editor**
2. Abre el archivo `supabase/migrations/016_consolidated_pending.sql` en el editor de código y **copia todo el contenido** (Ctrl+A, Ctrl+C). No copies desde este markdown: una viñeta `-` al inicio no es SQL válido.
3. Pega en el SQL Editor de Supabase y pulsa **Run**.
4. Si usas el record **Conversacional**, ejecuta también `supabase/migrations/017_conversational.sql`.
5. Para **notas históricas / Avanzado / editar unidades**, ejecuta `supabase/migrations/018_historical_scores_avanzado.sql`.
6. Para **bloquear acceso al portal del estudiante**, ejecuta `supabase/migrations/019_portal_access.sql`.
7. Para **correcciones Julio** (fórmula LEVEL %, renumerar alumnos, borrar borradores profesor), ejecuta `supabase/migrations/020_julio_correcciones.sql`.
8. Espera el mensaje **Success** y recarga la app.

## Qué agrega

| Función | Columnas / tablas |
|---------|-------------------|
| WhatsApp profesor | `profiles.phone_whatsapp` |
| WhatsApp alumnos | `students.phone_whatsapp` |
| PDF compartido | `reports.share_token` |
| Retroalimentación | `reports.director_feedback*` |
| Portal estudiante | tabla `student_portal` |
| Bloqueo portal | `student_portal.portal_access_enabled` (019) |
| Escaneos PDF | columnas + bucket `report-scans` |
| Clases conversacionales | `017_conversational.sql` |

## Variables `.env.local` necesarias

```
SUPABASE_SERVICE_ROLE_KEY=...
STUDENT_SESSION_SECRET=un-secreto-largo
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## WhatsApp — checklist

1. **Director:** Consolidado → guarda tu WhatsApp
2. **Profesor:** Perfil del profesor → WhatsApp del docente
3. **Alumnos:** Grupos y alumnos → cédula + WhatsApp al registrar
4. **Enviar informe (profesor):** abre WhatsApp al director si tiene número
5. **Director → pestaña WhatsApp del informe:** enviar a profesor y alumnos

## Portal estudiante

- Alumno debe tener **cédula** registrada en el grupo
- Informe debe estar **enviado** (no borrador)
- Login: `/estudiante/login` con cédula + PIN (primera vez configura PIN)
