/** Normaliza documento para comparar: mayúsculas, sin espacios ni guiones. */
export function normalizeDocumentId(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "");
}

export function isValidDocumentId(raw: string): boolean {
  const normalized = normalizeDocumentId(raw);
  return normalized.length >= 3 && normalized.length <= 32;
}
