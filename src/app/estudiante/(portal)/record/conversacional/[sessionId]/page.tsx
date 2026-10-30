import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentSession } from "@/lib/student-session";
import { getStudentPortal } from "@/lib/student-portal";
import { getConversationalPerformance } from "@/lib/student-academic";
import { StudentPortalHero } from "@/components/estudiante/StudentPortalHero";
import { getT } from "@/lib/i18n/get-t";
import { getServerLocale } from "@/lib/i18n/locale";
import { Card } from "@/components/ui";

function MetricBar({ label, value, max = 5 }: { label: string; value: number | null; max?: number }) {
  const pct = value != null ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="text-slate-600">{value != null ? value : "—"}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-[var(--primary)] transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default async function ConversacionalPerformancePage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const t = await getT();
  const locale = await getServerLocale();
  const dateLocale = locale === "es" ? "es-VE" : "en-US";
  const session = await getStudentSession();
  if (!session) redirect("/estudiante/login");

  const supabase = createAdminClient();
  const portal = await getStudentPortal(supabase, session.ci);
  if (!portal) redirect("/estudiante/login");

  let performance = null;
  try {
    performance = await getConversationalPerformance(supabase, session.ci, sessionId);
  } catch {
    performance = null;
  }

  if (!performance) notFound();

  const firstName = portal.full_name.split(/\s+/)[0] ?? portal.full_name;

  return (
    <div className="space-y-6">
      <StudentPortalHero firstName={firstName} />

      <Link
        href="/estudiante/record/conversacional"
        className="inline-block text-sm font-semibold text-[var(--primary)] hover:underline"
      >
        {t("sweep.backConversationalRecord")}
      </Link>

      <Card>
        <p className="text-xs font-bold uppercase tracking-wide text-[var(--primary)]">
          Conversational English
        </p>
        <h2 className="mt-1 text-xl font-bold text-[var(--primary-dark)]">
          {portal.full_name} — Performance by Unit
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {performance.classNumber ? `Class ${performance.classNumber}: ` : ""}
          {performance.topic} ·{" "}
          {new Date(performance.sessionDate).toLocaleDateString(dateLocale)}
        </p>

        <div className="mt-6 space-y-4">
          <MetricBar label="Fluency" value={performance.fluency} />
          <MetricBar label="Accuracy" value={performance.accuracy} />
          <MetricBar label="Self-Confidence" value={performance.selfConfidence} />
          <MetricBar label="Grammar" value={performance.grammar} max={5} />
          <MetricBar label="Pronunciation" value={performance.pronunciation} max={5} />
        </div>
      </Card>
    </div>
  );
}
