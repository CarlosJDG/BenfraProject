/**
 * Primer nombre + primer apellido (convención hispana).
 * - "Roberto Paz" → "Roberto Paz"
 * - "Roberto Paz Delgado" → "Roberto Paz" (no el segundo apellido)
 * - "Roberto José Paz Delgado" → "Roberto Paz"
 */
export function formatShortPersonName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return `${parts[0]} ${parts[1]}`;
  // 3: Nombre + PrimerApellido + SegundoApellido
  if (parts.length === 3) return `${parts[0]} ${parts[1]}`;
  // 4+: Nombre [SegundoNombre…] PrimerApellido SegundoApellido → nombre + penúltimo
  return `${parts[0]} ${parts[parts.length - 2]}`;
}
