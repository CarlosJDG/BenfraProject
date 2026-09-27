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
  label: string;
  icon: NavIconName;
  description?: string;
  matchPrefix?: string;
  section?: string;
  accent?: NavAccent;
  children?: NavItem[];
};

export const directorNav: NavItem[] = [
  {
    href: "/director",
    label: "Consolidado",
    icon: "chart",
    section: "Vista general",
    accent: "primary",
  },
  {
    href: "/director/grupos/nuevo",
    label: "Nuevo grupo",
    icon: "groups",
    section: "Gestión",
    accent: "accent",
    matchPrefix: "/director/grupos",
  },
  {
    href: "/director/profesores",
    label: "Profesores",
    icon: "teachers",
    section: "Gestión",
    accent: "navy",
    matchPrefix: "/director/profesores",
  },
  {
    href: "/director/historico-estudiantes",
    label: "Histórico de estudiantes",
    icon: "users",
    section: "Gestión",
    accent: "primary",
    matchPrefix: "/director/historico-estudiantes",
  },
  {
    href: "/director/record",
    label: "Récord académico",
    icon: "record",
    section: "Gestión",
    accent: "gold",
    matchPrefix: "/director/record",
  },
  {
    href: "/director/whatsapp",
    label: "WhatsApp",
    icon: "profile",
    section: "Comunicación",
    accent: "gold",
    description: "Avisos cuando un profesor envía un informe",
  },
];

export function estudianteNavForPortal(enrolledAvanzado: boolean): NavItem[] {
  const items: NavItem[] = [
    {
      href: "/estudiante",
      label: "Consolidado",
      icon: "chart",
      section: "Vista general",
      accent: "primary",
    },
    {
      href: "/estudiante/reporte-actual",
      label: "Informe actual",
      icon: "reports",
      section: "Académico",
      accent: "accent",
    },
    {
      href: "/estudiante/informes",
      label: "Historial",
      icon: "chart",
      section: "Académico",
      accent: "navy",
      matchPrefix: "/estudiante/informes",
    },
    {
      href: "/estudiante/constancia",
      label: "Constancia",
      icon: "certificate",
      section: "Documentos",
      accent: "gold",
    },
    {
      href: "/estudiante/record/intermedio-avanzado",
      label: "Récord académico",
      icon: "record",
      section: "Documentos",
      accent: "navy",
      matchPrefix: "/estudiante/record",
      description: enrolledAvanzado
        ? "Intermedio–Avanzado y Avanzado"
        : "Certificación de niveles",
      children: enrolledAvanzado
        ? [
            {
              href: "/estudiante/record/intermedio-avanzado",
              label: "Intermedio–Avanzado",
              icon: "record",
              accent: "navy",
            },
            {
              href: "/estudiante/record/avanzado",
              label: "Avanzado C1",
              icon: "record",
              accent: "gold",
            },
          ]
        : undefined,
    },
    {
      href: "/estudiante/datos",
      label: "Mis datos",
      icon: "profile",
      section: "Cuenta",
      accent: "primary",
    },
  ];

  return items;
}

export const estudianteNav: NavItem[] = estudianteNavForPortal(false);

export const profesorNav: NavItem[] = [
  {
    href: "/profesor",
    label: "Consolidado",
    icon: "chart",
    section: "Vista general",
    accent: "primary",
  },
  {
    href: "/profesor/grupos",
    label: "Mis grupos",
    icon: "groups",
    section: "Clases",
    accent: "accent",
    matchPrefix: "/profesor/grupos",
  },
  {
    href: "/profesor/informe/nuevo",
    label: "Crear informe",
    icon: "reports",
    section: "Clases",
    accent: "accent",
  },
  {
    href: "/profesor/informes",
    label: "Informes",
    icon: "reports",
    section: "Clases",
    accent: "navy",
    matchPrefix: "/profesor/informes",
  },
  {
    href: "/profesor/alumnos",
    label: "Alumnos",
    icon: "users",
    section: "Clases",
    accent: "gold",
    matchPrefix: "/profesor/alumnos",
  },
  {
    href: "/profesor/conversacional",
    label: "Conversacional",
    icon: "certificate",
    section: "Evaluación",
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
  const sections: { title: string; items: NavItem[] }[] = [];
  for (const item of items) {
    const title = item.section ?? "Menú";
    let group = sections.find((s) => s.title === title);
    if (!group) {
      group = { title, items: [] };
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
