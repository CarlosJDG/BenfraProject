import fs from "fs";
import path from "path";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { certificationDisplayLevel } from "@/lib/advanced-levels";
import { formatReportStudentName } from "@/lib/person-name";
import { TAGLINE } from "@/lib/program-groups";
import { programGroupLabel } from "@/lib/program-groups";
import { pdfResponse } from "@/lib/generate-report-pdf";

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

/** Plantilla LEVEL REPORT.pdf — mismo diseño que la vista previa del portal estudiante. */
export function generateStudentResultPdf(data: StudentResultPdfData): Buffer {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 18;
  let y = 16;

  const title = "LEVEL REPORT";
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(40, 40, 40);
  const titleW = doc.getTextWidth(title) + 12;
  const titleX = (pageWidth - titleW) / 2;
  doc.setDrawColor(80, 80, 80);
  doc.setLineWidth(0.5);
  doc.rect(titleX, y - 6, titleW, 11);
  doc.text(title, pageWidth / 2, y, { align: "center" });

  const logo = loadLogoDataUrl();
  if (logo) {
    doc.addImage(logo, "JPEG", pageWidth - margin - 24, 10, 22, 22);
  }

  y += 14;
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("STUDENT'S NAME:", margin, y);
  doc.setFont("helvetica", "normal");
  const shortName = formatReportStudentName(data.studentName).toUpperCase();
  doc.text(shortName, margin + 38, y);
  y += 8;

  doc.setFont("helvetica", "bold");
  doc.text("LEVEL:", margin, y);
  y += 6;
  const program = programGroupLabel(data.programGroup).toUpperCase();
  doc.setFont("helvetica", "normal");
  doc.text(program, pageWidth / 2, y, { align: "center" });
  y += 5;
  const displayLevel = certificationDisplayLevel(data.levelNumber);
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.setFont("helvetica", "bold");
  doc.text(`Nivel ${String(displayLevel).padStart(2, "0")}`, pageWidth / 2, y, {
    align: "center",
  });
  y += 10;

  doc.setTextColor(20, 20, 20);
  const classScore = data.classPerformanceScore?.toString() ?? "";
  const oralScore = data.finalOralGrade?.toString() ?? "";
  const writtenScore = data.finalWrittenGrade?.toString() ?? "";
  const levelPct = data.levelScorePercent != null ? `${data.levelScorePercent}%` : "%";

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
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8,
      valign: "middle",
    },
    bodyStyles: { fontSize: 13, halign: "center", minCellHeight: 14, textColor: SLATE },
    styles: { cellPadding: 3, lineColor: [148, 163, 184], lineWidth: 0.2 },
    margin: { left: margin, right: margin },
    didParseCell(hook) {
      if (hook.section === "head" && hook.row.index === 1) {
        hook.cell.styles.fillColor = [226, 232, 240];
        hook.cell.styles.textColor = [30, 41, 59];
        hook.cell.styles.fontSize = 7.5;
      }
    },
  });

  y =
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable?.finalY ?? y;

  autoTable(doc, {
    startY: y,
    body: [
      [
        {
          content: `LEVEL SCORE: ${levelPct}`,
          styles: { halign: "center", fontStyle: "bold", fontSize: 11, textColor: ACCENT },
        },
      ],
    ],
    theme: "grid",
    styles: { fillColor: [226, 232, 240], cellPadding: 4 },
    margin: { left: margin, right: margin },
  });

  y =
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable?.finalY ?? y + 12;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...SLATE);
  const note =
    "El índice porcentual expresado por el desempeño del participante está calculado en base a 100% siendo esta la ponderación más alta y 70% el mínimo aprobatorio para este nivel.";
  doc.text(doc.splitTextToSize(note, pageWidth - margin * 2), pageWidth / 2, y + 6, {
    align: "center",
  });

  doc.setTextColor(...ACCENT);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(10);
  doc.text(TAGLINE, pageWidth / 2, doc.internal.pageSize.getHeight() - 14, { align: "center" });

  return Buffer.from(doc.output("arraybuffer"));
}

export function studentResultPdfFilename(data: StudentResultPdfData): string {
  const level = String(certificationDisplayLevel(data.levelNumber)).padStart(2, "0");
  return `LEVEL-REPORT-${level}-${data.ci}.pdf`;
}

export { pdfResponse };
