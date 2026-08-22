-- Director puede activar/desactivar perfiles de profesores
CREATE POLICY "profiles_director_update_teachers"
  ON public.profiles FOR UPDATE
  USING (public.current_user_role() = 'director' AND role = 'teacher')
  WITH CHECK (public.current_user_role() = 'director' AND role = 'teacher');

-- Director puede eliminar grupos al borrar profesor sin informes
CREATE POLICY "courses_delete_director"
  ON public.courses FOR DELETE
  USING (public.current_user_role() = 'director');
