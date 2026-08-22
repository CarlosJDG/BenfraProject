/**
 * Documento de identidad / pasaporte — cualquier nacionalidad.
 * Normaliza para comparar: mayúsculas, sin espacios ni guiones.
 * Ej.: "v-12.345.678", "AB123456", "P1234567" → "V12345678", "AB123456", "P1234567"
 */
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

export function formatDocumentHint(): string {
  return "Cédula, pasaporte o documento extranjero (ej. V12345678, AB123456, P1234567)";
}

export function formatPhoneHint(): string {
  return "Incluye código de país (ej. +58 414…, +1 305…, +57 300…)";
}
