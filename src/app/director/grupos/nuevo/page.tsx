import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NuevoGrupoForm from "@/components/NuevoGrupoForm";
import { BackLink, PageHeader } from "@/components/ui";

export default async function NuevoGrupoPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "director") redirect("/profesor");

  const { data: teachers } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("role", "teacher")
    .eq("is_active", true)
    .order("full_name");

  const { data: levels } = await supabase
    .from("levels")
    .select("level_number, book_name")
    .order("level_number");

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <BackLink href="/director/grupos" label="Gestión de grupos" />
      <PageHeader title="Nuevo grupo" description="Asigna profesor, programa, nivel y horario." />
      <NuevoGrupoForm teachers={teachers ?? []} levels={levels ?? []} />
    </div>
  );
}
