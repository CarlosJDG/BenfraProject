import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { createClient } from "@/lib/supabase/server";
import { directorNav } from "@/lib/nav";

export default async function DirectorLayout({ children }: { children: React.ReactNode }) {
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

  return (
    <AppShell role="director" userName={profile.full_name ?? "Director"} navItems={directorNav}>
      {children}
    </AppShell>
  );
}
