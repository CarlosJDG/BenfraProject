import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { createClient } from "@/lib/supabase/server";
import { profesorNav } from "@/lib/nav";

export default async function ProfesorLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login/profesor");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, is_active")
    .eq("id", user.id)
    .single();

  if (profile?.role === "director") redirect("/director");
  if (profile?.is_active === false) redirect("/login/profesor");

  return (
    <AppShell role="teacher" userName={profile?.full_name ?? "Profesor"} navItems={profesorNav}>
      {children}
    </AppShell>
  );
}
