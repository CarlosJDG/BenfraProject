import fs from "fs";
import path from "path";
import { jsPDF } from "jspdf";
import { TAGLINE } from "@/lib/program-groups";
import { programGroupLabel } from "@/lib/program-groups";
import { pdfResponse } from "@/lib/generate-report-pdf";

const BLACK: [number, number, number] = [0, 0, 0];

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
    const candidates = [
      path.join(process.cwd(), "public", "logo.jpeg"),
      path.join(process.cwd(), "logo.jpeg"),
    ];
    for (const logoPath of candidates) {
      if (!fs.existsSync(logoPath)) continue;
      const buffer = fs.readFileSync(logoPath);
      return `data:image/jpeg;base64,${buffer.toString("base64")}`;
    }
    return null;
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
    doc.addImage(logo, "JPEG", pageWidth / 2 - 16, y, 32, 32);
    y += 38;
  }

  doc.setTextColor(...BLACK);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("REPÚBLICA BOLIVARIANA DE VENEZUELA", pageWidth / 2, y, { align: "center" });
  y += 5;
  doc.text("CENTRO EDUCATIVO BENJAMIN FRANKLIN", pageWidth / 2, y, { align: "center" });
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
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
  doc.text("CONSTANCIA DE ESTUDIO", pageWidth / 2, y, { align: "center" });
  y += 14;

  const level = String(data.levelNumber).padStart(2, "0");
  const groupLabel = programGroupLabel(data.programGroup);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...BLACK);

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
  // Sin nombre del libro (pedido del cliente); solo programa, nivel y horario.
  const detail = `portador(a) del documento de identidad N° ${data.documentId}, se encuentra cursando estudios de idioma inglés en este plantel, en el programa ${groupLabel}, nivel ${level}, en el horario ${data.scheduleTime}.`;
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
  doc.text("MSC. JULIO C. DELGADO", pageWidth / 2, y, { align: "center" });
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("DIRECTOR", pageWidth / 2, y, { align: "center" });
  y += 12;

  doc.setFontSize(9);
  doc.setFont("helvetica", "italic");
  doc.text(TAGLINE, pageWidth / 2, y, { align: "center" });
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("0414-966.91.75 · benfraenglish@gmail.com", pageWidth / 2, y, { align: "center" });

  return Buffer.from(doc.output("arraybuffer"));
}

export function constanciaPdfFilename(documentId: string): string {
  return `Constancia-Estudio-${documentId}.pdf`;
}

export { pdfResponse };
