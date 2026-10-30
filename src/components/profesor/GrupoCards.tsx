"use client";

import Link from "next/link";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { PDF_LINKS } from "@/lib/pdf-links";
import { programGroupLabel } from "@/lib/program-groups";

type Course = {
  id: string;
  level_number: number;
  schedule_time: string;
  program_group: string;
  student_count?: number;
  levels: { book_name: string; cefr_level: string | null } | null;
};

export function GrupoCards({ courses }: { courses: Course[] }) {
  const { t } = useLanguage();
  if (!courses.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center">
        <p className="text-4xl">📚</p>
        <p className="mt-3 font-semibold text-slate-700">{t("teacher.noGroups")}</p>
        <p className="mt-1 text-sm text-slate-500">
          El director debe crear tu curso y registrar estudiantes.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {courses.map((course) => (
        <article key={course.id} className="group-card p-5">
          <div className="flex items-start justify-between gap-2">
            <span className="badge bg-[var(--primary)] text-white">
              {programGroupLabel(course.program_group)}
            </span>
            {course.levels?.cefr_level && (
              <span className="badge bg-[var(--gold-soft)] text-amber-800">{course.levels.cefr_level}</span>
            )}
          </div>
          <h3 className="mt-3 text-2xl font-bold text-[var(--primary-dark)]">
            Nivel {String(course.level_number).padStart(2, "0")}
          </h3>
          <p className="mt-1 text-sm font-medium text-slate-600">{course.levels?.book_name}</p>
          <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100">🕐</span>
            {course.schedule_time}
          </p>
          {typeof course.student_count === "number" && (
            <p className="mt-2 flex items-center gap-2 text-xs font-medium text-slate-600">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--primary)]/10">👥</span>
              {course.student_count} alumno{course.student_count !== 1 ? "s" : ""}
            </p>
          )}
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Link
              href={`/profesor/alumnos#grupo-${course.id}`}
              className="inline-flex flex-1 items-center justify-center rounded-xl border border-[var(--border)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--primary)] transition hover:bg-slate-50"
            >
              Ver alumnos ({course.student_count ?? 0})
            </Link>
            {(course.student_count ?? 0) > 0 ? (
              <>
                <a
                  href={PDF_LINKS.template(course.id)}
                  download
                  className="inline-flex flex-1 items-center justify-center rounded-xl border border-[var(--border)] bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  {t("group.downloadTemplate")}
                </a>
                <Link
                  href={`/profesor/informe/nuevo?curso=${course.id}`}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--primary)] to-[var(--primary-light)] px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:opacity-95"
                >
                  + Informe de nivel
                </Link>
                <Link
                  href={`/profesor/conversacional/${course.id}`}
                  className="inline-flex flex-1 items-center justify-center rounded-xl border border-[var(--border)] bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Conversacional
                </Link>
              </>
            ) : (
              <span
                title={t("sweep.directorMustRegisterStudents")}
                className="inline-flex flex-1 cursor-not-allowed items-center justify-center rounded-xl bg-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-500"
              >
                {t("sweep.noStudentsYet")}
              </span>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
