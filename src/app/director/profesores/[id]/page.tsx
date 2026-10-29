import Link from "next/link";
import { redirect } from "next/navigation";
import { programGroupLabel } from "@/lib/program-groups";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/get-t";
import { getServerLocale } from "@/lib/i18n/locale";
import { BackLink, Card } from "@/components/ui";

export default async function DirectorProfesorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const t = await getT();
  const locale = await getServerLocale();
  const dateLocale = locale === "es" ? "es-VE" : "en-US";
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

  const { data: teacher } = await supabase
    .from("profiles")
    .select("id, full_name, is_active, created_at")
    .eq("id", id)
    .eq("role", "teacher")
    .single();

  if (!teacher) redirect("/director/profesores");

  const [{ data: courses }, { data: reports }] = await Promise.all([
    supabase
      .from("courses")
      .select("id, level_number, schedule_time, program_group, is_active, academic_period")
      .eq("teacher_id", id)
      .order("level_number"),
    supabase
      .from("reports")
      .select(
        "id, course_id, status, level_number, schedule_time, program_group, submitted_at, created_at, scan_original_name, director_feedback, director_feedback_sent_at"
      )
      .eq("teacher_id", id)
      .order("created_at", { ascending: false }),
  ]);

  const enviados = reports?.filter((r) => r.status === "submitted").length ?? 0;
  const borradores = reports?.filter((r) => r.status === "draft").length ?? 0;
  const conRetro = reports?.filter((r) => r.director_feedback_sent_at).length ?? 0;

  return (
    <div className="space-y-6">
      <BackLink href="/director/profesores" label={t("teacherDetail.back")} />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--primary)]">
            {t("teacherDetail.profile")}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[var(--primary-dark)]">{teacher.full_name}</h1>
          <p className="mt-1 text-sm text-slate-600">
            {t("teacherDetail.since", {
              date: new Date(teacher.created_at).toLocaleDateString(dateLocale),
            })}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            teacher.is_active
              ? "bg-emerald-100 text-emerald-800"
              : "bg-slate-200 text-slate-600"
          }`}
        >
          {teacher.is_active ? t("common.active") : t("common.inactive")}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {t("teacherDetail.assignedGroups")}
          </p>
          <p className="mt-1 text-3xl font-bold text-[var(--primary)]">{courses?.length ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {t("teacherDetail.submittedReports")}
          </p>
          <p className="mt-1 text-3xl font-bold text-emerald-700">{enviados}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {t("teacherDetail.drafts")}
          </p>
          <p className="mt-1 text-3xl font-bold text-amber-600">{borradores}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {t("teacherDetail.feedbacks")}
          </p>
          <p className="mt-1 text-3xl font-bold text-blue-700">{conRetro}</p>
        </Card>
      </div>

      <Card>
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
          {t("teacherDetail.assignedGroups")}
        </h2>
        {!courses?.length ? (
          <p className="mt-3 text-sm text-slate-500">{t("teacherDetail.noGroups")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {courses.map((course) => (
              <li
                key={course.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="font-semibold text-[var(--primary-dark)]">
                    {programGroupLabel(course.program_group)} ·{" "}
                    {t("common.levelN", {
                      n: String(course.level_number).padStart(2, "0"),
                    })}
                  </p>
                  <p className="text-sm text-slate-600">
                    {course.schedule_time} · {course.academic_period}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      course.is_active
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {course.is_active ? t("common.active") : t("common.inactive")}
                  </span>
                  <Link
                    href={`/director/grupos/${course.id}`}
                    className="text-sm font-semibold text-[var(--primary)] hover:underline"
                  >
                    {t("teacherDetail.viewGroup")}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <section>
        <div className="mb-3">
          <h2 className="text-lg font-bold text-[var(--primary-dark)]">
            {t("teacherDetail.reportsTitle")}
          </h2>
          <p className="text-sm text-slate-600">{t("teacherDetail.reportsHint")}</p>
        </div>

        <div className="table-scroll rounded-2xl border border-[var(--border)] bg-white shadow-[var(--shadow-sm)]">
          <table className="text-sm">
            <thead className="bg-slate-50 text-left">
              <tr>
                <th className="px-4 py-3 font-semibold text-slate-600">{t("common.group")}</th>
                <th className="px-4 py-3 font-semibold text-slate-600">{t("table.level")}</th>
                <th className="px-4 py-3 font-semibold text-slate-600">{t("table.schedule")}</th>
                <th className="px-4 py-3 font-semibold text-slate-600">{t("table.status")}</th>
                <th className="px-4 py-3 font-semibold text-slate-600">
                  {t("teacherDetail.submittedCol")}
                </th>
                <th className="px-4 py-3 font-semibold text-slate-600">
                  {t("teacherDetail.feedbackCol")}
                </th>
                <th className="px-4 py-3 font-semibold text-slate-600">{t("table.action")}</th>
              </tr>
            </thead>
            <tbody>
              {!reports?.length ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    {t("teacherDetail.noReports")}
                  </td>
                </tr>
              ) : (
                reports.map((report) => (
                  <tr key={report.id} className="border-t border-slate-100 hover:bg-slate-50/80">
                    <td className="px-4 py-3">{programGroupLabel(report.program_group)}</td>
                    <td className="px-4 py-3">
                      {String(report.level_number).padStart(2, "0")}
                    </td>
                    <td className="px-4 py-3">{report.schedule_time}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          report.status === "submitted"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {report.status === "submitted"
                          ? t("status.submitted")
                          : t("status.draft")}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {report.submitted_at
                        ? new Date(report.submitted_at).toLocaleDateString(dateLocale)
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {report.director_feedback_sent_at ? (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                          {t("teacherDetail.feedbackSent")}
                        </span>
                      ) : report.status === "submitted" ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                          {t("teacherDetail.feedbackPending")}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/director/informe/${report.id}?desde=profesor`}
                        className="inline-flex rounded-lg bg-[var(--primary)]/10 px-3 py-1.5 text-xs font-bold text-[var(--primary)] transition hover:bg-[var(--primary)]/15"
                      >
                        {t("teacherDetail.manageReport")}
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
