import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentSession } from "@/lib/student-session";
import { getStudentPortal } from "@/lib/student-portal";
import { estudianteNav } from "@/lib/nav";

export default async function EstudiantePortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getStudentSession();
  if (!session) redirect("/estudiante/login");

  let fullName = "Estudiante";
  try {
    const supabase = createAdminClient();
    const portal = await getStudentPortal(supabase, session.ci);
    fullName = portal?.full_name ?? fullName;
  } catch {
    redirect("/estudiante/login");
  }

  return (
    <AppShell role="student" userName={fullName} navItems={estudianteNav}>
      {children}
    </AppShell>
  );
}
