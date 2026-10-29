import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getTeacherActiveCourses } from "@/lib/queries";
import { programGroupLabel } from "@/lib/program-groups";
import { getT } from "@/lib/i18n/get-t";
import { PageHeader } from "@/components/ui";

export default async function ProfesorConversacionalIndexPage() {
  const t = await getT();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login/profesor");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role === "director") redirect("/director");

  const courses = await getTeacherActiveCourses(supabase, user.id);

  return (
    <div className="space-y-6">
      <PageHeader title={t("conv.pageTitle")} />

      {!courses.length ? (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-sm text-slate-600">
          {t("conv.noGroups")}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {courses.map((course) => (
            <Link
              key={course.id}
              href={`/profesor/conversacional/${course.id}`}
              className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-[var(--shadow-sm)] transition hover:border-[var(--primary)]/30 hover:shadow-md"
            >
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--primary)]">
                {programGroupLabel(course.program_group)}
              </p>
              <h2 className="mt-1 text-xl font-bold text-[var(--primary-dark)]">
                {t("common.levelN", {
                  n: String(course.level_number).padStart(2, "0"),
                })}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {course.levels?.book_name} · {course.schedule_time}
              </p>
              <p className="mt-3 text-sm font-semibold text-[var(--primary)]">
                {t("conv.manageClasses")}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
