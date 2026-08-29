import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentSession } from "@/lib/student-session";
import { getStudentPortal, isStudentPortalAccessEnabled } from "@/lib/student-portal";
import { estudianteNavForPortal } from "@/lib/nav";

export default async function EstudiantePortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getStudentSession();
  if (!session) redirect("/estudiante/login");

  let fullName = "Estudiante";
  let enrolledAvanzado = false;
  try {
    const supabase = createAdminClient();
    const portal = await getStudentPortal(supabase, session.ci);
    if (!isStudentPortalAccessEnabled(portal)) {
      redirect("/estudiante/login?blocked=1");
    }
    fullName = portal?.full_name ?? fullName;
    enrolledAvanzado = Boolean(portal?.enrolled_avanzado);
  } catch {
    redirect("/estudiante/login");
  }

  return (
    <AppShell
      role="student"
      userName={fullName}
      navItems={estudianteNavForPortal(enrolledAvanzado)}
    >
      {children}
    </AppShell>
  );
}
