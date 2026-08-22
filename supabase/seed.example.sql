-- Datos de ejemplo y usuarios iniciales
-- Ejecutar DESPUÉS de 001_schema.sql y de crear usuarios en Authentication

-- Ejemplo: crear curso nivel 2 (ajusta teacher_id al UUID del profesor)
-- insert into public.courses (level_number, schedule_time, teacher_id, academic_period)
-- values (2, '04:30pm – 05:40pm', 'UUID-DEL-PROFESOR', '2026-1');

-- Ejemplo: estudiantes del grupo
-- insert into public.students (course_id, row_number, ci, full_name) values
-- ('UUID-DEL-CURSO', 1, 'V-12345678', 'Nombre Alumno 1');

-- Para convertir un usuario en DIRECTOR (ejecutar en SQL Editor):
-- update public.profiles set role = 'director' where id = 'UUID-DEL-USUARIO';
