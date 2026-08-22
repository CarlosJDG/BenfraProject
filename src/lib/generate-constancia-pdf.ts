import fs from "fs";
import path from "path";
import { jsPDF } from "jspdf";
import { TAGLINE } from "@/lib/program-groups";
import { programGroupLabel } from "@/lib/program-groups";
import { pdfResponse } from "@/lib/generate-report-pdf";

const PRIMARY: [number, number, number] = [30, 58, 95];
const ACCENT: [number, number, number] = [200, 16, 46];

export type ConstanciaPdfData = {
  studentName: string;
  documentId: string;
  programGroup: string;
  scheduleTime: string;
  bookName: string;
  levelNumber: number;
};

function loadLogoDataUrl(): string | null {
  try {
    const logoPath = path.join(process.cwd(), "public", "logo.jpeg");
    if (!fs.existsSync(logoPath)) return null;
    const buffer = fs.readFileSync(logoPath);
    return `data:image/jpeg;base64,${buffer.toString("base64")}`;
  } catch {
    return null;
  }
}

function formatTodayLong(): string {
  return new Date().toLocaleDateString("es-VE", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function generateConstanciaPdf(data: ConstanciaPdfData): Buffer {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 22;
  const contentW = pageWidth - margin * 2;
  let y = 18;

  const logo = loadLogoDataUrl();
  if (logo) {
    doc.addImage(logo, "JPEG", pageWidth / 2 - 14, y, 28, 28);
    y += 34;
  }

  doc.setTextColor(...PRIMARY);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("REPÚBLICA BOLIVARIANA DE VENEZUELA", pageWidth / 2, y, { align: "center" });
  y += 5;
  doc.text("CENTRO EDUCATIVO BENJAMIN FRANKLIN", pageWidth / 2, y, { align: "center" });
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text("RIF: J-501789495", pageWidth / 2, y, { align: "center" });
  y += 4;
  doc.text(
    "Urb. Concordia, Calle La Charaguara Lote 2, Edificio 4713-94359. Cabimas, Edo. Zulia.",
    pageWidth / 2,
    y,
    { align: "center", maxWidth: contentW }
  );
  y += 12;

  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...ACCENT);
  doc.text("CONSTANCIA DE ESTUDIO", pageWidth / 2, y, { align: "center" });
  y += 14;

  const level = String(data.levelNumber).padStart(2, "0");
  const groupLabel = programGroupLabel(data.programGroup);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(30, 41, 59);

  const intro =
    "Quien suscribe, Director del Centro Educativo Benjamin Franklin, hace constar por medio de la presente que el(la) estudiante";
  doc.text(doc.splitTextToSize(intro, contentW), margin, y);
  y += 12;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(data.studentName.toUpperCase(), pageWidth / 2, y, { align: "center" });
  y += 10;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const detail = `portador(a) del documento de identidad N° ${data.documentId}, se encuentra cursando estudios de idioma inglés en este plantel, en el programa ${groupLabel}, nivel ${level} (${data.bookName}), en el horario ${data.scheduleTime}.`;
  const detailLines = doc.splitTextToSize(detail, contentW);
  doc.text(detailLines, margin, y);
  y += detailLines.length * 5 + 8;

  const closing =
    "Constancia que se expide a solicitud de la parte interesada, en la ciudad de Cabimas, Estado Zulia, a los fines consiguientes.";
  doc.text(doc.splitTextToSize(closing, contentW), margin, y);
  y += 12;

  doc.text(`${formatTodayLong()}.`, margin, y);
  y += 20;

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PRIMARY);
  doc.text("MSC. JULIO C. DELGADO", pageWidth / 2, y, { align: "center" });
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("DIRECTOR", pageWidth / 2, y, { align: "center" });
  y += 12;

  doc.setTextColor(...ACCENT);
  doc.setFontSize(9);
  doc.setFont("helvetica", "italic");
  doc.text(TAGLINE, pageWidth / 2, y, { align: "center" });
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.setFontSize(8);
  doc.text("0414-966.91.75 · benfraenglish@gmail.com", pageWidth / 2, y, { align: "center" });

  return Buffer.from(doc.output("arraybuffer"));
}

export function constanciaPdfFilename(documentId: string): string {
  return `Constancia-Estudio-${documentId}.pdf`;
}

export { pdfResponse };
