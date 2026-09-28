export type PersonNameParts = {
  firstNames: string;
  paternalSurname: string;
  maternalSurname: string;
};

/** Une nombres + apellido paterno + apellido materno en un solo string. */
export function composeFullName(parts: Partial<PersonNameParts> | null | undefined): string {
  return [parts?.firstNames, parts?.paternalSurname, parts?.maternalSurname]
    .map((p) => (p ?? "").trim())
    .filter(Boolean)
    .join(" ");
}

/**
 * Separa un nombre completo legado (mejor esfuerzo).
 * 2: Nombre + Paterno
 * 3: Nombre + Paterno + Materno
 * 4+: Nombres… + Paterno + Materno (últimos dos = apellidos)
 */
export function parseFullNameParts(fullName: string): PersonNameParts {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return { firstNames: "", paternalSurname: "", maternalSurname: "" };
  }
  if (parts.length === 1) {
    return { firstNames: parts[0], paternalSurname: "", maternalSurname: "" };
  }
  if (parts.length === 2) {
    return { firstNames: parts[0], paternalSurname: parts[1], maternalSurname: "" };
  }
  if (parts.length === 3) {
    return {
      firstNames: parts[0],
      paternalSurname: parts[1],
      maternalSurname: parts[2],
    };
  }
  return {
    firstNames: parts.slice(0, -2).join(" "),
    paternalSurname: parts[parts.length - 2],
    maternalSurname: parts[parts.length - 1],
  };
}

/** Nombre completo para reporte / PDF (todo junto). */
export function formatReportStudentName(
  fullNameOrParts: string | Partial<PersonNameParts>
): string {
  if (typeof fullNameOrParts === "string") {
    const composed = composeFullName(parseFullNameParts(fullNameOrParts));
    return composed || fullNameOrParts.trim();
  }
  return composeFullName(fullNameOrParts);
}

/** @deprecated usar formatReportStudentName — el reporte muestra el nombre completo junto. */
export function formatShortPersonName(fullName: string): string {
  return formatReportStudentName(fullName);
}
