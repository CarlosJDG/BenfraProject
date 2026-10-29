"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ConfirmProvider } from "@/components/ConfirmProvider";
import { DeveloperWatermark } from "@/components/DeveloperWatermark";
import { SidebarGreeting } from "@/components/SidebarGreeting";
import { StudentSignOutButton } from "@/components/estudiante/StudentSignOutButton";
import { NavIcon } from "@/components/NavIcon";
import { LanguageToggle } from "@/components/i18n/LanguageToggle";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { groupNavBySection, isNavActive, navAccentStyles, type NavItem } from "@/lib/nav";

function SidebarContent({
  role,
  userName,
  navItems,
  onNavigate,
}: {
  role: "director" | "teacher" | "student";
  userName: string;
  navItems: NavItem[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const sections = groupNavBySection(navItems);
  const firstName = userName.split(/\s+/).filter(Boolean)[0] ?? userName;

  return (
    <>
      <div className="relative overflow-hidden border-b border-white/10 px-4 pb-4 pt-6">
        <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-[var(--accent)]/25 blur-2xl" />
        <div className="pointer-events-none absolute -left-4 bottom-0 h-16 w-16 rounded-full bg-white/10 blur-xl" />
        <div className="relative flex items-center gap-3">
          <div className="relative">
            <Image
              src="/logo.jpeg"
              alt="Benfra"
              width={48}
              height={48}
              className="rounded-full ring-2 ring-white/30 shadow-lg"
            />
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[var(--primary-dark)] bg-emerald-400" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold leading-tight tracking-wide">{t("brand.name")}</p>
            <p className="text-xs font-medium uppercase tracking-wider text-white/60">
              {role === "director"
                ? t("brand.directorRole")
                : role === "student"
                  ? t("brand.studentRole")
                  : t("brand.teacherRole")}
            </p>
          </div>
        </div>
      </div>

      <SidebarGreeting firstName={firstName} role={role} />

      <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {sections.map((section) => (
          <div key={section.sectionKey}>
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-white/40">
              {t(section.sectionKey)}
            </p>
            <div className="space-y-1">
              {section.items.map((item) => {
                const active = isNavActive(pathname, item);
                const childActive = item.children?.some((c) => isNavActive(pathname, c));
                const accent = navAccentStyles[item.accent ?? "primary"];
                return (
                  <div key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className={`group relative flex items-start gap-3 rounded-xl px-3 py-2.5 transition-all duration-200 ${
                        active && !childActive
                          ? "bg-white/15 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                          : active
                            ? "text-white"
                            : "text-white/70 hover:bg-white/8 hover:text-white"
                      }`}
                    >
                      {active && !childActive && (
                        <span
                          className={`absolute left-0 top-1/2 h-8 w-1 -translate-y-1/2 rounded-r-full ${accent.bar} ${accent.glow}`}
                        />
                      )}
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                          active && !childActive ? accent.iconActive : accent.iconIdle
                        }`}
                      >
                        <NavIcon name={item.icon} className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 pt-0.5">
                        <span className="block text-sm font-semibold leading-tight">{t(item.labelKey)}</span>
                        {item.descriptionKey && (
                          <span className="mt-0.5 block text-[11px] leading-snug text-white/45 group-hover:text-white/55">
                            {t(item.descriptionKey)}
                          </span>
                        )}
                      </span>
                    </Link>
                    {item.children?.length ? (
                      <div className="ml-4 mt-1 space-y-0.5 border-l border-white/10 pl-3">
                        {item.children.map((child) => {
                          const subActive = isNavActive(pathname, child);
                          return (
                            <Link
                              key={child.href}
                              href={child.href}
                              onClick={onNavigate}
                              className={`block rounded-lg px-2 py-1.5 text-[12px] font-medium transition ${
                                subActive
                                  ? "bg-white/12 text-white"
                                  : "text-white/50 hover:bg-white/6 hover:text-white/80"
                              }`}
                            >
                              {t(child.labelKey)}
                            </Link>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/10 bg-black/15 px-4 py-4">
        {role === "student" ? (
          <StudentSignOutButton />
        ) : (
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm font-semibold text-white/90 transition hover:border-white/25 hover:bg-white/10"
            >
              {t("shell.signOut")}
            </button>
          </form>
        )}
      </div>
    </>
  );
}

export function AppShell({
  role,
  userName,
  navItems,
  children,
}: {
  role: "director" | "teacher" | "student";
  userName: string;
  navItems: NavItem[];
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { t } = useLanguage();
  const firstName = userName.split(/\s+/)[0] ?? userName;

  const sidebarInner = (
    <aside className="sidebar-panel flex h-full min-h-0 flex-col text-white">
      <SidebarContent
        role={role}
        userName={userName}
        navItems={navItems}
        onNavigate={() => setMobileOpen(false)}
      />
    </aside>
  );

  return (
    <ConfirmProvider>
      <div className="flex min-h-screen">
        <div className="sticky top-0 hidden h-screen w-[var(--sidebar-width)] shrink-0 lg:block">
          {sidebarInner}
        </div>

        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              type="button"
              className="absolute inset-0 animate-overlay-in bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
              aria-label={t("shell.closeMenu")}
            />
            <div className="absolute left-0 top-0 flex h-full w-[min(100%,var(--sidebar-width))] flex-col animate-macos-modal-in shadow-2xl">
              {sidebarInner}
            </div>
          </div>
        )}

        <div className="main-canvas flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-white/80 backdrop-blur-xl">
            <div className="flex items-center gap-3 px-4 py-3 lg:px-8">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl border border-[var(--border)] bg-white p-2.5 text-[var(--primary)] shadow-sm lg:hidden"
                aria-label={t("shell.openMenu")}
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              <div className="min-w-0 flex-1 lg:hidden">
                <p className="truncate text-sm font-bold text-[var(--primary-dark)]">
                  {t("shell.hello", { name: firstName })}
                </p>
                <p className="text-[11px] text-slate-500">
                  {role === "director"
                    ? t("role.director")
                    : role === "student"
                      ? t("role.student")
                      : t("role.teacher")}
                </p>
              </div>
              <div className="ml-auto">
                <LanguageToggle variant="onLight" />
              </div>
            </div>
          </header>

          <main className="flex-1 animate-page-in">
            <div className="mx-auto max-w-6xl px-4 py-6 lg:px-8 lg:py-8">{children}</div>
          </main>

          <footer className="hidden border-t border-[var(--border)] bg-white/50 px-8 py-4 backdrop-blur-sm lg:block">
            <p className="tagline text-center text-sm">{t("brand.tagline")}</p>
          </footer>

          <DeveloperWatermark />
        </div>
      </div>
    </ConfirmProvider>
  );
}
