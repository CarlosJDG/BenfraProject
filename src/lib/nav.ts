import type { MessageKey } from "@/lib/i18n/dictionaries";

export type NavIconName =
  | "home"
  | "groups"
  | "reports"
  | "chart"
  | "users"
  | "teachers"
  | "profile"
  | "certificate"
  | "record";

export type NavAccent = "primary" | "accent" | "gold" | "navy";

export type NavItem = {
  href: string;
  labelKey: MessageKey;
  icon: NavIconName;
  descriptionKey?: MessageKey;
  matchPrefix?: string;
  sectionKey?: MessageKey;
  accent?: NavAccent;
  children?: NavItem[];
};

export const directorNav: NavItem[] = [
  {
    href: "/director",
    labelKey: "nav.consolidated",
    icon: "chart",
    sectionKey: "nav.overview",
    accent: "primary",
  },
  {
    href: "/director/grupos/nuevo",
    labelKey: "nav.newGroup",
    icon: "groups",
    sectionKey: "nav.management",
    accent: "accent",
    matchPrefix: "/director/grupos",
  },
  {
    href: "/director/profesores",
    labelKey: "nav.teachers",
    icon: "teachers",
    sectionKey: "nav.management",
    accent: "navy",
    matchPrefix: "/director/profesores",
  },
  {
    href: "/director/historico-estudiantes",
    labelKey: "nav.studentHistory",
    icon: "users",
    sectionKey: "nav.management",
    accent: "primary",
    matchPrefix: "/director/historico-estudiantes",
  },
  {
    href: "/director/record",
    labelKey: "nav.academicRecord",
    icon: "record",
    sectionKey: "nav.management",
    accent: "gold",
    matchPrefix: "/director/record",
  },
  {
    href: "/director/whatsapp",
    labelKey: "nav.whatsapp",
    icon: "profile",
    sectionKey: "nav.communication",
    accent: "gold",
    descriptionKey: "nav.whatsappDesc",
  },
];

export function estudianteNavForPortal(enrolledAvanzado: boolean): NavItem[] {
  const items: NavItem[] = [
    {
      href: "/estudiante",
      labelKey: "nav.consolidated",
      icon: "chart",
      sectionKey: "nav.overview",
      accent: "primary",
    },
    {
      href: "/estudiante/reporte-actual",
      labelKey: "nav.currentReport",
      icon: "reports",
      sectionKey: "nav.academic",
      accent: "accent",
    },
    {
      href: "/estudiante/informes",
      labelKey: "nav.history",
      icon: "chart",
      sectionKey: "nav.academic",
      accent: "navy",
      matchPrefix: "/estudiante/informes",
    },
    {
      href: "/estudiante/constancia",
      labelKey: "nav.certificate",
      icon: "certificate",
      sectionKey: "nav.documents",
      accent: "gold",
    },
    {
      href: "/estudiante/record/intermedio-avanzado",
      labelKey: "nav.academicRecord",
      icon: "record",
      sectionKey: "nav.documents",
      accent: "navy",
      matchPrefix: "/estudiante/record",
      descriptionKey: enrolledAvanzado ? "nav.recordBothTracks" : "nav.recordCertLevels",
      children: enrolledAvanzado
        ? [
            {
              href: "/estudiante/record/intermedio-avanzado",
              labelKey: "nav.intermediateAdvanced",
              icon: "record",
              accent: "navy",
            },
            {
              href: "/estudiante/record/avanzado",
              labelKey: "nav.advancedC1",
              icon: "record",
              accent: "gold",
            },
          ]
        : undefined,
    },
    {
      href: "/estudiante/datos",
      labelKey: "nav.myData",
      icon: "profile",
      sectionKey: "nav.account",
      accent: "primary",
    },
  ];

  return items;
}

export const estudianteNav: NavItem[] = estudianteNavForPortal(false);

export const profesorNav: NavItem[] = [
  {
    href: "/profesor",
    labelKey: "nav.consolidated",
    icon: "chart",
    sectionKey: "nav.overview",
    accent: "primary",
  },
  {
    href: "/profesor/grupos",
    labelKey: "nav.myGroups",
    icon: "groups",
    sectionKey: "nav.classes",
    accent: "accent",
    matchPrefix: "/profesor/grupos",
  },
  {
    href: "/profesor/informe/nuevo",
    labelKey: "nav.createReport",
    icon: "reports",
    sectionKey: "nav.classes",
    accent: "accent",
  },
  {
    href: "/profesor/informes",
    labelKey: "nav.reports",
    icon: "reports",
    sectionKey: "nav.classes",
    accent: "navy",
    matchPrefix: "/profesor/informes",
  },
  {
    href: "/profesor/alumnos",
    labelKey: "nav.students",
    icon: "users",
    sectionKey: "nav.classes",
    accent: "gold",
    matchPrefix: "/profesor/alumnos",
  },
  {
    href: "/profesor/conversacional",
    labelKey: "nav.conversational",
    icon: "certificate",
    sectionKey: "nav.evaluation",
    accent: "gold",
    matchPrefix: "/profesor/conversacional",
  },
];

export function isNavActive(pathname: string, item: NavItem): boolean {
  if (item.children?.length) {
    return item.children.some((child) => isNavActive(pathname, child));
  }
  if (item.href === "/profesor" || item.href === "/director" || item.href === "/estudiante") {
    return pathname === item.href;
  }
  if (item.matchPrefix) {
    return pathname === item.href || pathname.startsWith(`${item.matchPrefix}`);
  }
  return pathname === item.href;
}

export function groupNavBySection(items: NavItem[]) {
  const sections: { sectionKey: MessageKey; items: NavItem[] }[] = [];
  for (const item of items) {
    const sectionKey = item.sectionKey ?? "nav.menu";
    let group = sections.find((s) => s.sectionKey === sectionKey);
    if (!group) {
      group = { sectionKey, items: [] };
      sections.push(group);
    }
    group.items.push(item);
  }
  return sections;
}

export function userInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export const navAccentStyles: Record<
  NavAccent,
  { bar: string; iconActive: string; iconIdle: string; glow: string }
> = {
  primary: {
    bar: "bg-[var(--primary-light)]",
    iconActive: "bg-[var(--primary-light)] text-white",
    iconIdle: "bg-white/10 text-white/80 group-hover:bg-[var(--primary-light)]/30",
    glow: "shadow-[0_0_12px_rgba(45,82,128,0.55)]",
  },
  accent: {
    bar: "bg-[var(--accent)]",
    iconActive: "bg-[var(--accent)] text-white",
    iconIdle: "bg-white/10 text-white/80 group-hover:bg-[var(--accent)]/25",
    glow: "shadow-[0_0_12px_rgba(200,16,46,0.55)]",
  },
  gold: {
    bar: "bg-[var(--gold)]",
    iconActive: "bg-[var(--gold)] text-[var(--primary-dark)]",
    iconIdle: "bg-white/10 text-white/80 group-hover:bg-[var(--gold)]/25",
    glow: "shadow-[0_0_12px_rgba(212,168,67,0.45)]",
  },
  navy: {
    bar: "bg-[#2d5280]",
    iconActive: "bg-[#2d5280] text-white",
    iconIdle: "bg-white/10 text-white/80 group-hover:bg-[#2d5280]/35",
    glow: "shadow-[0_0_12px_rgba(45,82,128,0.45)]",
  },
};
