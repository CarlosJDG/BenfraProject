import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LanguageToggle } from "@/components/i18n/LanguageToggle";
import { createClient } from "@/lib/supabase/server";
import { getStudentSession } from "@/lib/student-session";
import { translate } from "@/lib/i18n/dictionaries";
import { getServerLocale } from "@/lib/i18n/locale";

export default async function HomePage() {
  const locale = await getServerLocale();
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);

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
    if (profile?.role === "teacher") redirect("/profesor");
  }

  const studentSession = await getStudentSession();
  if (studentSession) redirect("/estudiante");

  const portals = [
    {
      href: "/login/director",
      title: t("home.directorTitle"),
      subtitle: t("home.directorSubtitle"),
      accent: "from-[var(--primary-dark)] to-[var(--primary)]",
    },
    {
      href: "/login/profesor",
      title: t("home.teacherTitle"),
      subtitle: t("home.teacherSubtitle"),
      accent: "from-[var(--gold)] to-[#e8c56a]",
    },
    {
      href: "/estudiante/login",
      title: t("home.studentTitle"),
      subtitle: t("home.studentSubtitle"),
      accent: "from-[var(--accent)] to-[#e0304a]",
    },
  ] as const;

  return (
    <main className="relative min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      <div className="absolute right-4 top-4 z-10 sm:right-6 sm:top-6">
        <LanguageToggle variant="onLight" />
      </div>
      <div className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center px-4 py-10 text-center">
        <Image
          src="/logo.jpeg"
          alt="Benjamin Franklin"
          width={120}
          height={120}
          className="mb-6 rounded-full shadow-md"
          priority
        />
        <h1 className="text-2xl font-bold text-[var(--primary)]">{t("brand.center")}</h1>
        <p className="tagline mt-3 max-w-sm text-xl">{t("brand.tagline")}</p>
        <p className="mt-6 text-sm text-slate-500">{t("home.choosePortal")}</p>

        <div className="mt-8 grid w-full gap-4 sm:grid-cols-3">
          {portals.map((portal) => (
            <Link
              key={portal.href}
              href={portal.href}
              className="group rounded-2xl border border-[var(--border)] bg-white p-6 text-left shadow-[var(--shadow-sm)] transition hover:border-[var(--primary)]/25 hover:shadow-md"
            >
              <span
                className={`inline-flex rounded-lg bg-gradient-to-br ${portal.accent} px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white`}
              >
                {portal.subtitle}
              </span>
              <h2 className="mt-3 text-lg font-bold text-[var(--primary-dark)] group-hover:text-[var(--primary)]">
                {portal.title}
              </h2>
              <span className="mt-4 inline-flex text-sm font-semibold text-[var(--primary)]">
                {t("home.enter")}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
