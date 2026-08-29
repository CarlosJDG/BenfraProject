import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DirectorRecordForm } from "@/components/DirectorRecordForm";
import { BackLink, PageHeader } from "@/components/ui";

export default async function DirectorRecordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login/director");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "director") redirect("/profesor");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <BackLink href="/director" label="Panel" />
      <PageHeader title="Récord académico" />
      <DirectorRecordForm />
    </div>
  );
}
