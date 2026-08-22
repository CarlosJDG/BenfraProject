import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentSession } from "@/lib/student-session";
import { getStudentPortal } from "@/lib/student-portal";
import { getStudentCourseInfo } from "@/lib/student-academic";
import { programGroupLabel } from "@/lib/program-groups";
import { StudentPortalHero } from "@/components/estudiante/StudentPortalHero";
import { StudentConstanciaPdfButton } from "@/components/estudiante/StudentRecordPdfButton";
import { Card } from "@/components/ui";

export default async function ConstanciaPage() {
  const session = await getStudentSession();
  if (!session) redirect("/estudiante/login");

  const supabase = createAdminClient();
  const portal = await getStudentPortal(supabase, session.ci);
  if (!portal) redirect("/estudiante/login");

  const course = await getStudentCourseInfo(supabase, session.ci);
  const firstName = portal.full_name.split(/\s+/)[0] ?? portal.full_name;
  const level = course ? String(course.levelNumber).padStart(2, "0") : "—";

  return (
    <div className="space-y-6">
      <StudentPortalHero firstName={firstName} />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-sm)]">
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 text-center">
          <p className="text-xs font-bold uppercase text-slate-600">
            República Bolivariana de Venezuela
          </p>
          <p className="text-sm font-bold text-[var(--primary-dark)]">
            Centro Educativo Benjamin Franklin
          </p>
          <h2 className="mt-3 text-xl font-bold text-[var(--accent)]">CONSTANCIA DE ESTUDIO</h2>
        </div>

        <div className="space-y-4 p-6 text-sm leading-relaxed text-slate-700">
          <p>
            Quien suscribe, Director del Centro Educativo Benjamin Franklin, hace constar por medio de
            la presente que el(la) estudiante{" "}
            <strong className="text-slate-900">{portal.full_name}</strong>, portador(a) del
            documento de identidad N° <strong className="text-slate-900">{session.ci}</strong>,
            {course ? (
              <>
                {" "}
                se encuentra cursando estudios de idioma inglés en este plantel, en el programa{" "}
                <strong>{programGroupLabel(course.programGroup)}</strong>, nivel {level} (
                {course.bookName}), en el horario <strong>{course.scheduleTime}</strong>.
              </>
            ) : (
              " se encuentra inscrito(a) en este plantel."
            )}
          </p>
          <p>
            Constancia que se expide a solicitud de la parte interesada, en la ciudad de Cabimas,
            Estado Zulia.
          </p>
          <p className="pt-4 text-center font-bold text-[var(--primary-dark)]">
            MSC. JULIO C. DELGADO
            <br />
            <span className="text-sm font-normal text-slate-600">Director</span>
          </p>
        </div>

        <div className="flex justify-end border-t border-slate-100 px-6 py-4">
          <StudentConstanciaPdfButton />
        </div>
      </div>

      {!course ? (
        <Card>
          <p className="text-sm text-slate-600">
            Tu constancia se generará con los datos de inscripción. Si falta información del curso,
            contacta a dirección académica.
          </p>
        </Card>
      ) : null}
    </div>
  );
}
