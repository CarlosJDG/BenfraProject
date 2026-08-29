import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProfesoresManager from "@/components/ProfesoresManager";

export default async function ProfesoresPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login/director");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "director") redirect("/profesor");

  const { data: teachers } = await supabase
    .from("profiles")
    .select("id, full_name, is_active, created_at")
    .eq("role", "teacher")
    .order("full_name");

  return (
    <div className="mx-auto max-w-5xl">
      <ProfesoresManager initialTeachers={teachers ?? []} />
    </div>
  );
}
