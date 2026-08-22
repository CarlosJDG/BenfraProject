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

export type NavItem = {
  href: string;
  label: string;
  icon: NavIconName;
  description?: string;
  matchPrefix?: string;
  section?: string;
  children?: NavItem[];
};

export const directorNav: NavItem[] = [
  { href: "/director", label: "Consolidado", icon: "chart", description: "KPIs e informes", section: "Panel" },
  { href: "/director/grupos", label: "Grupos y alumnos", icon: "groups", description: "Registrar y editar alumnos", matchPrefix: "/director/grupos", section: "Gestión" },
  { href: "/director/profesores", label: "Profesores", icon: "teachers", description: "Informes y cuentas", matchPrefix: "/director/profesores", section: "Gestión" },
];

export const estudianteNav: NavItem[] = [
  {
    href: "/estudiante",
    label: "Inicio",
    icon: "home",
    description: "Resumen del día",
    section: "Panel",
  },
  {
    href: "/estudiante/reporte-actual",
    label: "Reporte actual",
    icon: "reports",
    description: "Informe de nivel vigente",
    matchPrefix: "/estudiante/reporte-actual",
    section: "Panel",
  },
  {
    href: "/estudiante/record/intermedio-avanzado",
    label: "Record académico",
    icon: "record",
    description: "Certificaciones de aprobación",
    matchPrefix: "/estudiante/record",
    section: "Panel",
    children: [
      {
        href: "/estudiante/record/intermedio-avanzado",
        label: "Intermedio - Avanzado",
        icon: "record",
        matchPrefix: "/estudiante/record/intermedio-avanzado",
      },
      {
        href: "/estudiante/record/avanzado",
        label: "Avanzado",
        icon: "record",
        matchPrefix: "/estudiante/record/avanzado",
      },
      {
        href: "/estudiante/record/conversacional",
        label: "Conversacional",
        icon: "record",
        matchPrefix: "/estudiante/record/conversacional",
      },
    ],
  },
  {
    href: "/estudiante/constancia",
    label: "Constancia de estudio",
    icon: "certificate",
    description: "Certificado de inscripción",
    matchPrefix: "/estudiante/constancia",
    section: "Panel",
  },
];

export const profesorNav: NavItem[] = [
  { href: "/profesor", label: "Inicio", icon: "home", description: "Resumen del día", section: "Panel" },
  { href: "/profesor/grupos", label: "Mis grupos", icon: "groups", description: "Cursos asignados", matchPrefix: "/profesor/grupos", section: "Panel" },
  { href: "/profesor/alumnos", label: "Mis alumnos", icon: "users", description: "Lista de estudiantes", matchPrefix: "/profesor/alumnos", section: "Panel" },
  {
    href: "/profesor/informes",
    label: "Mis informes",
    icon: "reports",
    description: "Borradores y enviados",
    matchPrefix: "/profesor/informe",
    section: "Panel",
  },
  {
    href: "/profesor/conversacional",
    label: "Conversacional",
    icon: "record",
    description: "Clases y desempeño",
    matchPrefix: "/profesor/conversacional",
    section: "Panel",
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
