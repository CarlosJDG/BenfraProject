"use client";

import { QuickStat, QuickStatRow } from "@/components/ActionCenter";
import {
  ProfesorGruposTable,
  ProfesorInformesTable,
} from "@/components/panel/profesor/ProfesorPanelSections";
import { StudentRankingPanel } from "@/components/ranking/StudentRankingPanel";
import type { RankingPeriodView } from "@/lib/student-ranking";

type Course = {
  id: string;
  level_number: number;
  schedule_time: string;
  program_group: string;
  student_count?: number;
  levels: { book_name: string; cefr_level: string | null } | null;
};

type Report = {
  id: string;
  course_id: string;
  status: string;
  level_number: number;
  schedule_time: string;
  program_group: string;
  submitted_at: string | null;
  created_at: string;
  director_feedback_sent_at?: string | null;
};

type Student = {
  id: string;
  row_number: number;
  ci: string | null;
  full_name: string;
};

type Group = {
  courseId: string;
  program_group: string;
  level_number: number;
  schedule_time: string;
  book_name: string;
  students: Student[];
};

export function ProfesorPanelShell({
  firstName,
  courses,
  reports,
  groups,
  enviados,
  borradores,
  totalStudents,
  ranking,
}: {
  firstName: string;
  courses: Course[];
  reports: Report[];
  groups: Group[];
  enviados: number;
  borradores: number;
  totalStudents: number;
  ranking: RankingPeriodView;
}) {
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-[var(--primary-dark)]">Consolidado</h1>
        <p className="mt-1 text-sm text-slate-600">Hola, {firstName}</p>
      </header>

      <QuickStatRow>
        <QuickStat label="Mis grupos" value={courses.length} tone="primary" />
        <QuickStat label="Mis alumnos" value={totalStudents} tone="gold" />
        <QuickStat label="Enviados" value={enviados} tone="success" />
        <QuickStat label="Borradores" value={borradores} tone="warning" />
      </QuickStatRow>

      <StudentRankingPanel ranking={ranking} showHistory={false} />

      <ProfesorGruposTable courses={courses} groups={groups} />
      <ProfesorInformesTable reports={reports} />
    </div>
  );
}
