import { normalizeDocumentId } from "@/lib/identity";

/**
 * Teléfono internacional para WhatsApp (E.164 sin el +).
 * Acepta cualquier país; si parece número local venezolano, se antepone 58.
 */
export function normalizeWhatsAppPhone(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null;

  let digits = raw.replace(/\D/g, "");
  if (!digits) return null;

  if (digits.startsWith("00")) digits = digits.slice(2);

  // Heurística Venezuela solo si no trae código de país explícito largo
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = `58${digits.slice(1)}`;
  } else if (digits.length === 10 && digits.startsWith("4")) {
    digits = `58${digits}`;
  }

  // E.164: entre 8 y 15 dígitos (código país + número)
  if (digits.length < 8 || digits.length > 15) return null;

  return digits;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const normalized = normalizeWhatsAppPhone(phone);
  if (!normalized) throw new Error("Teléfono inválido. Usa código de país, ej. +58, +1, +57.");

  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function formatWhatsAppDisplay(phone: string | null | undefined): string | null {
  const normalized = normalizeWhatsAppPhone(phone);
  if (!normalized) return null;
  return `+${normalized}`;
}

export function getAppBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  }
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return "http://localhost:3000";
}

export function buildFeedbackWhatsAppMessage(opts: {
  teacherName: string;
  groupLabel: string;
  levelNumber: number;
  scheduleTime: string;
  feedback: string;
}): string {
  const level = String(opts.levelNumber).padStart(2, "0");
  return [
    `Hola ${opts.teacherName},`,
    "",
    "*Retroalimentación — Centro Educativo Benjamin Franklin*",
    "",
    `Informe: ${opts.groupLabel} · Nivel ${level} · ${opts.scheduleTime}`,
    "",
    opts.feedback.trim(),
    "",
    "— Dirección académica",
  ].join("\n");
}

export function buildInformePdfWhatsAppMessage(opts: {
  teacherName: string;
  groupLabel: string;
  levelNumber: number;
  scheduleTime: string;
  downloadUrl: string;
}): string {
  const level = String(opts.levelNumber).padStart(2, "0");
  return [
    `Hola ${opts.teacherName},`,
    "",
    "*Informe de nivel — Centro Educativo Benjamin Franklin*",
    "",
    `Grupo: ${opts.groupLabel}`,
    `Nivel: ${level} · Horario: ${opts.scheduleTime}`,
    "",
    "Descarga tu informe en PDF aquí:",
    opts.downloadUrl,
    "",
    "(Enlace válido por 7 días)",
    "",
    "— Dirección académica",
  ].join("\n");
}

function resultHeadline(status: import("@/lib/types").StudentResult | null): string {
  switch (status) {
    case "aprobado":
      return "APROBADO";
    case "en_riesgo":
      return "EN RIESGO";
    case "reprobado":
      return "REPROBADO";
    default:
      return "PENDIENTE";
  }
}

export function buildStudentResultWhatsAppMessage(opts: {
  studentName: string;
  groupLabel: string;
  levelNumber: number;
  scheduleTime: string;
  bookName?: string;
  levelScorePercent: number | null;
  resultStatus: import("@/lib/types").StudentResult | null;
  portalUrl?: string;
}): string {
  const level = String(opts.levelNumber).padStart(2, "0");
  const score = opts.levelScorePercent != null ? `${opts.levelScorePercent}%` : "—";
  const portalLine = opts.portalUrl
    ? [
        "",
        "Descarga tu informe PDF en el portal del estudiante:",
        opts.portalUrl,
        "(Ingresa con tu documento de identidad y PIN)",
      ]
    : [];
  return [
    `Hola ${opts.studentName},`,
    "",
    "*Resultado de nivel — Centro Educativo Benjamin Franklin*",
    "",
    `Programa: ${opts.groupLabel}`,
    `Nivel: ${level} · Horario: ${opts.scheduleTime}`,
    opts.bookName ? `Libro: ${opts.bookName}` : "",
    "",
    `*Resultado: ${resultHeadline(opts.resultStatus)}*`,
    `Promedio de nivel: ${score}`,
    ...portalLine,
    "",
    "— Dirección académica",
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildDirectorReportSubmittedMessage(opts: {
  directorName: string;
  teacherName: string;
  groupLabel: string;
  levelNumber: number;
  scheduleTime: string;
}): string {
  const level = String(opts.levelNumber).padStart(2, "0");
  return [
    `Hola ${opts.directorName},`,
    "",
    "*Nuevo informe enviado — Benjamin Franklin*",
    "",
    `Profesor: ${opts.teacherName}`,
    `Grupo: ${opts.groupLabel}`,
    `Nivel: ${level} · Horario: ${opts.scheduleTime}`,
    "",
    "Revisa el consolidado en el portal de dirección.",
    "",
    "— Sistema Benfra",
  ].join("\n");
}
