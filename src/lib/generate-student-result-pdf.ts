import fs from "fs";
import path from "path";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { TAGLINE } from "@/lib/program-groups";
import { programGroupLabel } from "@/lib/program-groups";
import { pdfResponse } from "@/lib/generate-report-pdf";

const PRIMARY: [number, number, number] = [30, 58, 95];
const ACCENT: [number, number, number] = [200, 16, 46];
const SLATE: [number, number, number] = [51, 65, 85];

export type StudentResultPdfData = {
  studentName: string;
  ci: string;
  programGroup: string;
  levelNumber: number;
  scheduleTime: string;
  bookName: string;
  submittedAt: string | null;
  classPerformanceScore: number | null;
  finalOralGrade: number | null;
  finalWrittenGrade: number | null;
  levelScorePercent: number | null;
  resultStatus: string | null;
  observations: string | null;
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

/**
 * Plantilla real LEVEL REPORT.pdf (informe individual del estudiante).
 * Landscape — ORAL / WRITTEN / LEVEL SCORE %.
 */
export function generateStudentResultPdf(data: StudentResultPdfData): Buffer {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  let y = 14;

  // Título en recuadro
  doc.setDrawColor(80, 80, 80);
  doc.setLineWidth(0.6);
  const title = "LEVEL REPORT";
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(40, 40, 40);
  const titleW = doc.getTextWidth(title) + 10;
  const titleX = (pageWidth - titleW) / 2;
  doc.rect(titleX, y, titleW, 12);
  doc.text(title, pageWidth / 2, y + 8.5, { align: "center" });

  const logo = loadLogoDataUrl();
  if (logo) {
    doc.addImage(logo, "JPEG", pageWidth - margin - 28, 10, 26, 26);
  }

  y = 32;

  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(20, 20, 20);
  doc.text("STUDENT'S NAME:", margin, y);
  doc.setFont("helvetica", "normal");
  doc.text(data.studentName.toUpperCase(), margin + 42, y);
  y += 8;

  doc.setFont("helvetica", "bold");
  doc.text("LEVEL:", margin, y);
  doc.setFont("helvetica", "normal");
  const program = programGroupLabel(data.programGroup).toUpperCase();
  doc.text(program, pageWidth / 2, y + 8, { align: "center" });
  y += 18;

  const classScore = data.classPerformanceScore?.toString() ?? "";
  const oralScore = data.finalOralGrade?.toString() ?? "";
  const writtenScore = data.finalWrittenGrade?.toString() ?? "";
  const levelPct =
    data.levelScorePercent != null ? `${data.levelScorePercent}%` : "%";

  autoTable(doc, {
    startY: y,
    head: [
      [
        { content: "ORAL EVALUATION", colSpan: 2, styles: { halign: "center" } },
        { content: "WRITTEN EVALUATION", styles: { halign: "center" } },
      ],
      [
        "CLASS PERFORMANCE\n(10 points)",
        "FINAL ORAL GRADE\n(90 points)",
        "FINAL WRITTEN GRADE\n(100 points)",
      ],
    ],
    body: [[classScore, oralScore, writtenScore]],
    theme: "grid",
    headStyles: {
      fillColor: [20, 20, 20],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 9,
      valign: "middle",
    },
    bodyStyles: { fontSize: 14, halign: "center", minCellHeight: 16, textColor: SLATE },
    styles: { cellPadding: 3 },
    margin: { left: margin + 20, right: margin + 20 },
    didParseCell(hook) {
      if (hook.section === "head" && hook.row.index === 1) {
        hook.cell.styles.fillColor = [220, 220, 220];
        hook.cell.styles.textColor = [20, 20, 20];
        hook.cell.styles.fontSize = 8;
        hook.cell.styles.halign = "center";
      }
    },
  });

  y = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable?.finalY ?? y) + 0;

  autoTable(doc, {
    startY: y,
    body: [
      [
        {
          content: `LEVEL SCORE: ${levelPct}`,
          styles: { halign: "center", fontStyle: "bold", fontSize: 12 },
        },
      ],
    ],
    theme: "grid",
    styles: { fillColor: [230, 230, 230], textColor: [20, 20, 20], cellPadding: 5 },
    margin: { left: margin + 20, right: margin + 20 },
  });

  y = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable?.finalY ?? y) + 10;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...SLATE);
  const note =
    "El índice porcentual expresado por el desempeño del participante está calculado en base a 100% siendo esta la ponderación más alta y 70% el mínimo aprobatorio para este nivel.";
  const noteLines = doc.splitTextToSize(note, pageWidth - margin * 2 - 40);
  doc.text(noteLines, pageWidth / 2, y, { align: "center" });

  doc.setTextColor(...ACCENT);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(11);
  doc.text(TAGLINE, pageWidth / 2, pageHeight - 12, { align: "center" });

  return Buffer.from(doc.output("arraybuffer"));
}

export function studentResultPdfFilename(data: StudentResultPdfData): string {
  const level = String(data.levelNumber).padStart(2, "0");
  return `LEVEL-REPORT-${level}-${data.ci}.pdf`;
}

export { pdfResponse };
