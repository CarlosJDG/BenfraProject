-- Ejecutar en Supabase → SQL Editor
-- Soluciona: "Database error creating new user"
--
-- El script npm run setup:users crea los perfiles manualmente;
-- este trigger no hace falta y suele causar el error 500.

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Opcional: conservar la función por si la necesitas después
-- DROP FUNCTION IF EXISTS public.handle_new_user();
