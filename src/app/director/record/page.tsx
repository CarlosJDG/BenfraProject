import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DirectorRecordForm } from "@/components/DirectorRecordForm";
import { BackLink, PageHeader } from "@/components/ui";
import { getT } from "@/lib/i18n/get-t";

export default async function DirectorRecordPage() {
  const t = await getT();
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
      <BackLink href="/director" label={t("director.panel")} />
      <PageHeader title={t("nav.academicRecord")} />
      <DirectorRecordForm />
    </div>
  );
}
