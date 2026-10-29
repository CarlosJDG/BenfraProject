import { redirect } from "next/navigation";
import { DirectorWhatsAppEditor } from "@/components/DirectorWhatsAppEditor";
import { PanelSection } from "@/components/ProfilePanel";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/get-t";

export default async function DirectorWhatsAppPage() {
  const t = await getT();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login/director");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, phone_whatsapp")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "director") redirect("/profesor");

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-[var(--primary-dark)]">{t("nav.whatsapp")}</h1>
        <p className="mt-1 text-sm text-slate-600">{t("director.whatsappHint")}</p>
      </header>

      <PanelSection id="whatsapp" title={t("director.yourWhatsapp")} accent="gold">
        <DirectorWhatsAppEditor initialPhone={profile.phone_whatsapp ?? null} />
      </PanelSection>
    </div>
  );
}
