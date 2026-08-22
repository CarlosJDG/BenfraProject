import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getStudentSession } from "@/lib/student-session";
import { TAGLINE } from "@/lib/program-groups";

const PORTALS = [
  {
    href: "/login",
    title: "Personal",
    subtitle: "Director y profesores",
    description: "Consolidado, grupos, informes, retroalimentación y envíos.",
    accent: "bg-[var(--primary)]",
  },
  {
    href: "/estudiante/login",
    title: "Estudiante",
    subtitle: "Alumnos y representantes",
    description: "Consulta tus resultados, actualiza datos y descarga informes PDF.",
    accent: "bg-emerald-600",
  },
] as const;

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role === "director") redirect("/director");
    redirect("/profesor");
  }

  const studentSession = await getStudentSession();
  if (studentSession) redirect("/estudiante");

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      <div className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-4 py-10 text-center">
        <Image
          src="/logo.jpeg"
          alt="Benjamin Franklin"
          width={120}
          height={120}
          className="mb-6 rounded-full shadow-md"
          priority
        />
        <h1 className="text-2xl font-bold text-[var(--primary)]">
          Centro Educativo Benjamin Franklin
        </h1>
        <p className="tagline mt-3 max-w-sm text-xl">{TAGLINE}</p>
        <p className="mt-6 max-w-md text-sm text-slate-500">
          Elige tu portal para acceder al sistema de informes de nivel, calificaciones y resultados
          académicos.
        </p>

        <div className="mt-10 grid w-full gap-4 sm:grid-cols-2">
          {PORTALS.map((portal) => (
            <Link
              key={portal.href}
              href={portal.href}
              className="group rounded-2xl border border-[var(--border)] bg-white p-6 text-left shadow-[var(--shadow-sm)] transition hover:border-[var(--primary)]/25 hover:shadow-md"
            >
              <span
                className={`inline-flex rounded-lg ${portal.accent} px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white`}
              >
                {portal.subtitle}
              </span>
              <h2 className="mt-3 text-lg font-bold text-[var(--primary-dark)] group-hover:text-[var(--primary)]">
                {portal.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{portal.description}</p>
              <span className="mt-4 inline-flex text-sm font-semibold text-[var(--primary)]">
                Entrar →
              </span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
