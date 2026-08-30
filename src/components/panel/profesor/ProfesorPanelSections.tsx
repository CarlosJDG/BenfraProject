"use client";

import { useMemo, useState } from "react";
import { PDF_LINKS } from "@/lib/pdf-links";
import { programGroupLabel } from "@/lib/program-groups";
import { DeleteDraftReportButton } from "@/components/DeleteDraftReportButton";
import { Modal } from "@/components/Modal";
import { ModalActionButton, ModalActionGrid, ModalInfoBox } from "@/components/ModalActionButton";
import { PanelSection } from "@/components/ProfilePanel";
import { Button } from "@/components/ui";

type Course = {
  id: string;
  level_number: number;
  schedule_time: string;
  program_group: string;
  student_count?: number;
  levels: { book_name: string; cefr_level: string | null } | null;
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

function StudentsModalBody({ students }: { students: Student[] }) {
  if (!students.length) {
    return (
      <ModalInfoBox tone="warning">
        Este grupo no tiene alumnos registrados. El director debe inscribirlos desde{" "}
        <strong>Gestionar alumnos</strong>.
      </ModalInfoBox>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="min-w-full text-sm">
        <thead className="bg-slate-50 text-left">
          <tr>
            <th className="px-3 py-2">Nº</th>
            <th className="px-3 py-2">Documento</th>
            <th className="px-3 py-2">Nombre</th>
          </tr>
        </thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.id} className="border-t border-slate-100">
              <td className="px-3 py-2">{s.row_number}</td>
              <td className="px-3 py-2">{s.ci ?? "—"}</td>
              <td className="px-3 py-2">{s.full_name}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProfesorGruposTable({
  courses,
  groups,
}: {
  courses: Course[];
  groups: Group[];
}) {
  const [courseModal, setCourseModal] = useState<Course | null>(null);
  const [studentsModal, setStudentsModal] = useState<Group | null>(null);

  const courseGroups = useMemo(
    () => Object.fromEntries(groups.map((g) => [g.courseId, g])),
    [groups]
  );

  function openStudents(courseId: string) {
    const g = courseGroups[courseId];
    if (g) setStudentsModal(g);
  }

  return (
    <>
      <PanelSection id="grupos" title="Mis grupos" accent="primary">
        {!courses.length ? (
          <ModalInfoBox tone="warning">
            Sin grupos asignados. El director debe crear tu curso y registrar estudiantes.
          </ModalInfoBox>
        ) : (
          <div className="data-table-wrap overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-left">
                <tr>
                  <th className="px-3 py-2">Grupo</th>
                  <th className="px-3 py-2">Nivel</th>
                  <th className="px-3 py-2">Horario</th>
                  <th className="px-3 py-2">Libro</th>
                  <th className="px-3 py-2">Alumnos</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {courses.map((course) => (
                  <tr key={course.id} className="border-t border-slate-100">
                    <td className="px-3 py-2.5">{programGroupLabel(course.program_group)}</td>
                    <td className="px-3 py-2.5">{String(course.level_number).padStart(2, "0")}</td>
                    <td className="px-3 py-2.5">{course.schedule_time}</td>
                    <td className="px-3 py-2.5">{course.levels?.book_name ?? "—"}</td>
                    <td className="px-3 py-2.5">{course.student_count ?? 0}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setCourseModal(course)}
                        className="benfra-btn benfra-btn--primary !px-3 !py-1.5 !text-xs"
                      >
                        Acciones
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PanelSection>

      <Modal
        open={!!courseModal}
        onClose={() => setCourseModal(null)}
        title={courseModal ? `Nivel ${String(courseModal.level_number).padStart(2, "0")}` : ""}
        subtitle={courseModal ? programGroupLabel(courseModal.program_group) : undefined}
        size="lg"
        accent="primary"
        footer={
          <Button variant="secondary" onClick={() => setCourseModal(null)}>
            Cerrar
          </Button>
        }
      >
        {courseModal ? (
          <>
            <ModalInfoBox>
              <strong>{courseModal.levels?.book_name}</strong> · {courseModal.schedule_time} ·{" "}
              {courseModal.student_count ?? 0} alumno{(courseModal.student_count ?? 0) !== 1 ? "s" : ""}
            </ModalInfoBox>
            <div className="mt-4">
              <ModalActionGrid>
                <ModalActionButton
                  icon="reports"
                  title="+ Crear informe de nivel"
                  variant="accent"
                  href={`/profesor/informe/nuevo?curso=${courseModal.id}`}
                  disabled={(courseModal.student_count ?? 0) === 0}
                />
                <ModalActionButton
                  icon="reports"
                  title="Descargar plantilla PDF"
                  variant="gold"
                  href={PDF_LINKS.template(courseModal.id)}
                />
                <ModalActionButton
                  icon="users"
                  title="Ver lista de alumnos"
                  variant="primary"
                  onClick={() => {
                    setCourseModal(null);
                    openStudents(courseModal.id);
                  }}
                />
                <ModalActionButton
                  icon="record"
                  title="Clases conversacionales"
                  variant="navy"
                  href={`/profesor/conversacional/${courseModal.id}`}
                />
              </ModalActionGrid>
            </div>
          </>
        ) : null}
      </Modal>

      <Modal
        open={!!studentsModal}
        onClose={() => setStudentsModal(null)}
        title={studentsModal ? `Alumnos · Nivel ${String(studentsModal.level_number).padStart(2, "0")}` : ""}
        subtitle={studentsModal ? programGroupLabel(studentsModal.program_group) : undefined}
        size="2xl"
        accent="gold"
      >
        {studentsModal ? <StudentsModalBody students={studentsModal.students} /> : null}
      </Modal>
    </>
  );
}

export function ProfesorInformesTable({ reports }: { reports: Report[] }) {
  const [reportModal, setReportModal] = useState<Report | null>(null);

  return (
    <>
      <PanelSection id="informes" title="Mis informes" accent="navy">
        {!reports.length ? (
          <ModalInfoBox>
            Ve a <strong>Crear informe</strong> en el menú lateral o abre un grupo desde{" "}
            <strong>Mis grupos</strong>.
          </ModalInfoBox>
        ) : (
          <div className="data-table-wrap overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-left">
                <tr>
                  <th className="px-3 py-2">Nivel</th>
                  <th className="px-3 py-2">Grupo</th>
                  <th className="px-3 py-2">Estado</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.id} className="border-t border-slate-100">
                    <td className="px-3 py-2.5">{String(r.level_number).padStart(2, "0")}</td>
                    <td className="px-3 py-2.5">{programGroupLabel(r.program_group)}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`badge ${r.status === "submitted" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}
                      >
                        {r.status === "submitted" ? "Enviado" : "Borrador"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setReportModal(r)}
                        className="benfra-btn benfra-btn--accent !px-3 !py-1.5 !text-xs"
                      >
                        Gestionar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PanelSection>

      <Modal
        open={!!reportModal}
        onClose={() => setReportModal(null)}
        title={reportModal ? `Informe · Nivel ${String(reportModal.level_number).padStart(2, "0")}` : ""}
        subtitle={reportModal ? programGroupLabel(reportModal.program_group) : undefined}
        size="md"
        accent="navy"
      >
        {reportModal ? (
          <ModalActionGrid>
            <ModalActionButton
              icon="reports"
              title={reportModal.status === "draft" ? "Continuar borrador" : "Ver informe"}
              variant="accent"
              href={`/profesor/informe/${reportModal.id}`}
            />
            {reportModal.status === "submitted" ? (
              <ModalActionButton
                icon="reports"
                title="Descargar PDF del informe"
                variant="gold"
                href={PDF_LINKS.report(reportModal.id)}
                external
              />
            ) : (
              <DeleteDraftReportButton
                reportId={reportModal.id}
                onDeleted={() => setReportModal(null)}
              />
            )}
            {reportModal.director_feedback_sent_at ? (
              <ModalInfoBox tone="success">
                Dirección académica envió retroalimentación sobre este informe.
              </ModalInfoBox>
            ) : null}
          </ModalActionGrid>
        ) : null}
      </Modal>
    </>
  );
}

export function ProfesorAlumnosList({ groups }: { groups: Group[] }) {
  const [studentsModal, setStudentsModal] = useState<Group | null>(null);

  return (
    <>
      <PanelSection id="alumnos" title="Mis alumnos" accent="gold">
        {!groups.length ? (
          <ModalInfoBox tone="warning">No tienes grupos con alumnos asignados.</ModalInfoBox>
        ) : (
          <div className="data-table-wrap overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-left">
                <tr>
                  <th className="px-3 py-2">Grupo</th>
                  <th className="px-3 py-2">Nivel</th>
                  <th className="px-3 py-2">Horario</th>
                  <th className="px-3 py-2">Alumnos</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {groups.map((g) => (
                  <tr key={g.courseId} className="border-t border-slate-100">
                    <td className="px-3 py-2.5">{programGroupLabel(g.program_group)}</td>
                    <td className="px-3 py-2.5">{String(g.level_number).padStart(2, "0")}</td>
                    <td className="px-3 py-2.5">{g.schedule_time}</td>
                    <td className="px-3 py-2.5">{g.students.length}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setStudentsModal(g)}
                        className="benfra-btn benfra-btn--gold !px-3 !py-1.5 !text-xs"
                        disabled={g.students.length === 0}
                      >
                        Ver lista
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PanelSection>

      <Modal
        open={!!studentsModal}
        onClose={() => setStudentsModal(null)}
        title={studentsModal ? `Alumnos · Nivel ${String(studentsModal.level_number).padStart(2, "0")}` : ""}
        subtitle={studentsModal ? programGroupLabel(studentsModal.program_group) : undefined}
        size="2xl"
        accent="gold"
      >
        {studentsModal ? <StudentsModalBody students={studentsModal.students} /> : null}
      </Modal>
    </>
  );
}
