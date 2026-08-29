import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { validateCourseForReport } from "@/lib/queries";
import ReportForm from "@/components/ReportForm";
import { BackLink, Card } from "@/components/ui";

export default async function NuevoInformePage({
  searchParams,
}: {
  searchParams: Promise<{ curso?: string }>;
}) {
  const { curso } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login/profesor");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .single();

  if (profile?.role === "director") redirect("/director");
  if (profile?.is_active === false) redirect("/login/profesor");

  if (!curso) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <BackLink href="/profesor/grupos" label="Mis grupos" />
        <Card>
          <p className="text-sm text-slate-600">
            Selecciona un grupo desde <strong>Mis grupos</strong> y pulsa «+ Informe».
          </p>
          <Link href="/profesor/grupos" className="mt-4 inline-block text-sm font-semibold text-[var(--primary)]">
            Ir a mis grupos →
          </Link>
        </Card>
      </div>
    );
  }

  const validation = await validateCourseForReport(supabase, curso, user.id);

  if (!validation.ok) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <BackLink href="/profesor/grupos" label="Mis grupos" />
        <Card>
          <p className="text-sm text-red-700">{validation.reason}</p>
          <Link href="/profesor/alumnos" className="mt-3 inline-block text-sm font-semibold text-[var(--primary)]">
            Ver mis alumnos →
          </Link>
        </Card>
      </div>
    );
  }

  if (validation.existingDraftId) {
    redirect(`/profesor/informe/${validation.existingDraftId}`);
  }

  return <ReportForm courseId={curso} />;
}
