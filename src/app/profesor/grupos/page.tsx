import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfesorPanelData } from "@/lib/profesor-dashboard";
import { ProfesorGruposTable } from "@/components/panel/profesor/ProfesorPanelSections";
import { getT } from "@/lib/i18n/get-t";

export default async function ProfesorGruposPage() {
  const t = await getT();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login/profesor");

  const { data: profile } = await supabase.from("profiles").select("role, full_name").eq("id", user.id).single();
  if (profile?.role === "director") redirect("/director");

  const { courses, groups } = await getProfesorPanelData(user.id);
  const firstName = profile?.full_name?.split(/\s+/)[0] ?? t("role.teacher");

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-[var(--primary-dark)]">{t("teacher.myGroups")}</h1>
        <p className="mt-1 text-sm text-slate-600">{t("director.hello", { name: firstName })}</p>
      </header>
      <ProfesorGruposTable courses={courses} groups={groups} />
    </div>
  );
}
