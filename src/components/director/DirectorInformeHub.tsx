"use client";

import { useRouter, useSearchParams } from "next/navigation";
import ReportForm from "@/components/ReportForm";
import { DirectorFeedbackForm } from "@/components/DirectorFeedbackForm";
import { ReportDocumentsPanel } from "@/components/ReportDocumentsPanel";
import { TeacherSendPanel } from "@/components/TeacherSendPanel";
import { StudentSendPanel } from "@/components/StudentSendPanel";
import { TeacherWhatsAppEditor } from "@/components/TeacherWhatsAppEditor";
import type { ReportStudentSummary } from "@/lib/report-student-summary";
import { programGroupLabel } from "@/lib/program-groups";
import { BackLink, Card } from "@/components/ui";

export type InformeTab = "calificaciones" | "retroalimentacion" | "documentos" | "envios";

const TABS: { id: InformeTab; label: string }[] = [
  { id: "calificaciones", label: "Calificaciones" },
  { id: "retroalimentacion", label: "Retroalimentación" },
  { id: "documentos", label: "Documentos PDF" },
  { id: "envios", label: "Envíos" },
];

export function DirectorInformeHub({
  reportId,
  courseId,
  teacherId,
  teacherName,
  teacherPhone,
  teacherEmail,
  programGroup,
  levelNumber,
  scheduleTime,
  bookName,
  status,
  feedback,
  feedbackSentAt,
  scanName,
  scanUploadedAt,
  studentSummary,
  backHref,
}: {
  reportId: string;
  courseId: string;
  teacherId: string;
  teacherName: string;
  teacherPhone: string | null;
  teacherEmail: string | null;
  programGroup: string;
  levelNumber: number;
  scheduleTime: string;
  bookName: string;
  status: string;
  feedback: string;
  feedbackSentAt: string | null;
  scanName: string | null;
  scanUploadedAt: string | null;
  studentSummary: ReportStudentSummary;
  backHref: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab") as InformeTab | "whatsapp" | null;
  const activeTab =
    tabParam === "whatsapp"
      ? "envios"
      : TABS.some((t) => t.id === tabParam)
        ? tabParam!
        : "calificaciones";

  function setTab(tab: InformeTab) {
    router.replace(`/director/informe/${reportId}?tab=${tab}`, { scroll: false });
  }

  const groupLabel = programGroupLabel(programGroup);
  const submitted = status === "submitted";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <BackLink href={backHref} label="Volver" />

      <header>
        <p className="text-xs font-bold uppercase tracking-wide text-[var(--primary)]">
          Gestión del informe
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[var(--primary-dark)]">
          {groupLabel} · Nivel {String(levelNumber).padStart(2, "0")}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Profesor: {teacherName} · {scheduleTime} · {bookName}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              submitted ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
            }`}
          >
            {submitted ? "Enviado" : "Borrador"}
          </span>
          {feedbackSentAt ? (
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
              Retroalimentación enviada
            </span>
          ) : null}
        </div>
      </header>

      <nav className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setTab(tab.id)}
            className={`rounded-xl border px-4 py-3 text-left transition ${
              activeTab === tab.id
                ? "border-[var(--primary)] bg-[var(--primary)]/5 shadow-sm"
                : "border-[var(--border)] bg-white hover:border-slate-300"
            }`}
          >
            <p
              className={`text-sm font-bold ${
                activeTab === tab.id ? "text-[var(--primary)]" : "text-slate-700"
              }`}
            >
              {tab.label}
            </p>
          </button>
        ))}
      </nav>

      <Card className="overflow-hidden border-[var(--border)] bg-white p-0">
        <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-3">
          <h2 className="font-semibold text-[var(--primary-dark)]">
            {TABS.find((t) => t.id === activeTab)?.label}
          </h2>
        </div>
        <div className="p-4 sm:p-6">
          {activeTab === "calificaciones" && (
            <ReportForm reportId={reportId} directorMode showDocumentsPanel={false} />
          )}

          {activeTab === "retroalimentacion" && (
            <DirectorFeedbackForm
              embedded
              reportId={reportId}
              teacherName={teacherName}
              programGroup={programGroup}
              levelNumber={levelNumber}
              scheduleTime={scheduleTime}
              status={status}
              initialFeedback={feedback}
              initialSentAt={feedbackSentAt}
              backHref={backHref}
            />
          )}

          {activeTab === "documentos" && (
            <ReportDocumentsPanel
              reportId={reportId}
              courseId={courseId}
              directorMode
              canUpload
              initialScan={{ name: scanName, uploadedAt: scanUploadedAt }}
              backBasePath="director"
            />
          )}

          {activeTab === "envios" && (
            <div className="space-y-4">
              <TeacherWhatsAppEditor
                teacherId={teacherId}
                teacherName={teacherName}
                initialPhone={teacherPhone}
              />
              <TeacherSendPanel
                reportId={reportId}
                teacherName={teacherName}
                teacherPhone={teacherPhone}
                teacherEmail={teacherEmail}
                programGroup={programGroup}
                levelNumber={levelNumber}
                scheduleTime={scheduleTime}
                feedback={feedback}
                feedbackSent={!!feedbackSentAt}
                reportSubmitted={submitted}
              />
              <StudentSendPanel
                reportId={reportId}
                groupLabel={groupLabel}
                levelNumber={levelNumber}
                scheduleTime={scheduleTime}
                bookName={bookName}
                reportSubmitted={submitted}
                summary={studentSummary}
              />
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
