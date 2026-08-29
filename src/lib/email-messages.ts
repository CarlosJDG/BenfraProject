import { getAppBaseUrl } from "@/lib/whatsapp";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function htmlParagraphs(text: string): string {
  return text
    .split("\n")
    .map((line) => (line.trim() ? `<p>${escapeHtml(line)}</p>` : "<br/>"))
    .join("");
}

export function buildFeedbackEmail(opts: {
  teacherName: string;
  groupLabel: string;
  levelNumber: number;
  scheduleTime: string;
  feedback: string;
}) {
  const level = String(opts.levelNumber).padStart(2, "0");
  const subject = `Retroalimentación · ${opts.groupLabel} · Nivel ${level}`;
  const text = [
    `Hola ${opts.teacherName},`,
    "",
    "Retroalimentación — Centro Educativo Benjamin Franklin",
    "",
    `Informe: ${opts.groupLabel} · Nivel ${level} · ${opts.scheduleTime}`,
    "",
    opts.feedback.trim(),
    "",
    "— Dirección académica",
  ].join("\n");

  return {
    subject,
    text,
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.5;color:#0f2440">
        <p>Hola ${escapeHtml(opts.teacherName)},</p>
        <p><strong>Retroalimentación — Centro Educativo Benjamin Franklin</strong></p>
        <p>Informe: ${escapeHtml(opts.groupLabel)} · Nivel ${level} · ${escapeHtml(opts.scheduleTime)}</p>
        <div style="margin:16px 0;padding:12px;background:#f8fafc;border-left:4px solid #1e3a5f">
          ${htmlParagraphs(opts.feedback.trim())}
        </div>
        <p>— Dirección académica</p>
      </div>
    `,
  };
}

export function buildInformePdfEmail(opts: {
  teacherName: string;
  groupLabel: string;
  levelNumber: number;
  scheduleTime: string;
  downloadUrl?: string;
}) {
  const level = String(opts.levelNumber).padStart(2, "0");
  const subject = `Informe de nivel · ${opts.groupLabel} · Nivel ${level}`;
  const text = [
    `Hola ${opts.teacherName},`,
    "",
    "Informe de nivel — Centro Educativo Benjamin Franklin",
    "",
    `Grupo: ${opts.groupLabel}`,
    `Nivel: ${level} · Horario: ${opts.scheduleTime}`,
    "",
    opts.downloadUrl
      ? `Descarga tu informe en PDF aquí:\n${opts.downloadUrl}\n\n(Enlace válido por 7 días)`
      : "Adjuntamos el informe en PDF a este correo.",
    "",
    "— Dirección académica",
  ].join("\n");

  const linkBlock = opts.downloadUrl
    ? `<p><a href="${escapeHtml(opts.downloadUrl)}">Descargar informe PDF</a> (válido 7 días)</p>`
    : "<p>El informe en PDF va adjunto a este correo.</p>";

  return {
    subject,
    text,
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.5;color:#0f2440">
        <p>Hola ${escapeHtml(opts.teacherName)},</p>
        <p><strong>Informe de nivel — Centro Educativo Benjamin Franklin</strong></p>
        <p>Grupo: ${escapeHtml(opts.groupLabel)} · Nivel ${level} · ${escapeHtml(opts.scheduleTime)}</p>
        ${linkBlock}
        <p>— Dirección académica</p>
      </div>
    `,
  };
}

export function buildStudentResultEmail(opts: {
  studentName: string;
  groupLabel: string;
  levelNumber: number;
  scheduleTime: string;
  bookName?: string;
  portalUrl?: string;
}) {
  const level = String(opts.levelNumber).padStart(2, "0");
  const portal = opts.portalUrl ?? `${getAppBaseUrl()}/estudiante/login`;
  const subject = `Resultado de nivel · ${opts.groupLabel} · Nivel ${level}`;
  const text = [
    "Centro Educativo Benjamin Franklin",
    "",
    `Hola, ${opts.studentName}`,
    "",
    "Te informamos que ya está disponible tu resultado de nivel.",
    "",
    `Programa: ${opts.groupLabel}`,
    `Nivel: ${level}`,
    `Horario: ${opts.scheduleTime}`,
    opts.bookName ? `Libro: ${opts.bookName}` : "",
    "",
    "Ingresa a la plataforma con tu documento de identidad y PIN para consultar tu calificación:",
    portal,
    "",
    "Nota: Recuerda que para visualizar la nota debes estar al día con el pago del nivel.",
    "",
    "Atentamente,",
    "Dirección Académica",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    subject,
    text,
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.5;color:#0f2440">
        <p><strong>Centro Educativo Benjamin Franklin</strong></p>
        <p>Hola, ${escapeHtml(opts.studentName)}</p>
        <p>Te informamos que ya está disponible tu resultado de nivel.</p>
        <ul>
          <li>Programa: ${escapeHtml(opts.groupLabel)}</li>
          <li>Nivel: ${level}</li>
          <li>Horario: ${escapeHtml(opts.scheduleTime)}</li>
          ${opts.bookName ? `<li>Libro: ${escapeHtml(opts.bookName)}</li>` : ""}
        </ul>
        <p>Ingresa con tu documento y PIN:</p>
        <p><a href="${escapeHtml(portal)}">${escapeHtml(portal)}</a></p>
        <p><em>Nota: Recuerda que para visualizar la nota debes estar al día con el pago del nivel.</em></p>
        <p>Atentamente,<br/>Dirección Académica</p>
      </div>
    `,
  };
}

export function buildDirectorReportSubmittedEmail(opts: {
  directorName: string;
  teacherName: string;
  groupLabel: string;
  levelNumber: number;
  scheduleTime: string;
  portalUrl?: string;
}) {
  const level = String(opts.levelNumber).padStart(2, "0");
  const portal = opts.portalUrl ?? `${getAppBaseUrl()}/director`;
  const subject = `Nuevo informe enviado · ${opts.groupLabel} · Nivel ${level}`;
  const text = [
    `Hola ${opts.directorName},`,
    "",
    "Nuevo informe enviado — Benjamin Franklin",
    "",
    `Profesor: ${opts.teacherName}`,
    `Grupo: ${opts.groupLabel}`,
    `Nivel: ${level} · Horario: ${opts.scheduleTime}`,
    "",
    `Revisa el consolidado en el portal: ${portal}`,
    "",
    "— Sistema Benfra",
  ].join("\n");

  return {
    subject,
    text,
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.5;color:#0f2440">
        <p>Hola ${escapeHtml(opts.directorName)},</p>
        <p><strong>Nuevo informe enviado — Benjamin Franklin</strong></p>
        <p>Profesor: ${escapeHtml(opts.teacherName)}</p>
        <p>Grupo: ${escapeHtml(opts.groupLabel)} · Nivel ${level} · ${escapeHtml(opts.scheduleTime)}</p>
        <p><a href="${escapeHtml(portal)}">Abrir portal de dirección</a></p>
        <p>— Sistema Benfra</p>
      </div>
    `,
  };
}
