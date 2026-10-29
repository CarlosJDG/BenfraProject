import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NuevoGrupoForm from "@/components/NuevoGrupoForm";
import { BackLink, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n/get-t";

export default async function NuevoGrupoPage() {
  const t = await getT();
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
    .select("id, full_name")
    .eq("role", "teacher")
    .eq("is_active", true)
    .order("full_name");

  const { data: levels } = await supabase
    .from("levels")
    .select("level_number, book_name, units_range")
    .order("level_number");

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <BackLink href="/director" label={t("director.panel")} />
      <PageHeader title={t("nav.newGroup")} />
      <NuevoGrupoForm teachers={teachers ?? []} levels={levels ?? []} />
    </div>
  );
}
