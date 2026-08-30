import fs from "fs";
import path from "path";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { TAGLINE } from "@/lib/program-groups";
import { programGroupLabel } from "@/lib/program-groups";
import type { ReportPrintData } from "@/lib/report-print-data";
import { sumOralTest } from "@/lib/scoring";
import { ATTENDANCE_FIELDS, resultLabel } from "@/lib/types";

const PRIMARY: [number, number, number] = [30, 58, 95];
const ACCENT: [number, number, number] = [200, 16, 46];
const SLATE_800: [number, number, number] = [30, 41, 59];

function formatDate(value: string | null): string {
  if (!value) return "—";
  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
}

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

export function buildReportPdfFilename(
  data: ReportPrintData,
  blankTemplate: boolean
): string {
  const level = String(data.report.level_number).padStart(2, "0");
  const group = data.report.program_group.replace(/_/g, "-");
  const prefix = blankTemplate ? "Plantilla" : "Informe";
  return `${prefix}-Nivel-${level}-${group}.pdf`;
}

export function generateReportPdf(
  data: ReportPrintData,
  options: { blankTemplate?: boolean } = {}
): Buffer {
  const { blankTemplate = false } = options;
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 10;

  const logo = loadLogoDataUrl();
  if (logo) {
    doc.addImage(logo, "JPEG", pageWidth / 2 - 12, y, 24, 24);
    y += 26;
  }

  doc.setTextColor(...ACCENT);
  doc.setFontSize(11);
  doc.setFont("helvetica", "italic");
  doc.text(TAGLINE, pageWidth / 2, y, { align: "center" });
  y += 6;

  doc.setTextColor(...PRIMARY);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("STUDENT'S LEVEL REPORT", pageWidth / 2, y, { align: "center" });
  y += 5;

  doc.setTextColor(100, 116, 139);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(data.bookName, pageWidth / 2, y, { align: "center" });
  y += 4;

  if (blankTemplate) {
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(
      "Plantilla en blanco — imprime, completa a mano y sube el PDF escaneado.",
      pageWidth / 2,
      y,
      { align: "center" }
    );
    y += 5;
  }

  const groupLabel = programGroupLabel(data.report.program_group);
  const meta = [
    `GRUPO: ${groupLabel}`,
    `LEVEL: ${String(data.report.level_number).padStart(2, "0")}`,
    `TIME: ${data.report.schedule_time}`,
    `TEACHER: ${data.teacherName}`,
    `ORAL TEST: ${formatDate(data.report.oral_test_date)}`,
    `WRITTEN TEST: ${formatDate(data.report.written_test_date)}`,
    `Mínimo aprobatorio: ${data.passingThreshold}%`,
  ].join("   |   ");

  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);
  doc.text(meta, pageWidth / 2, y, { align: "center", maxWidth: pageWidth - 16 });
  y += 6;

  const attendanceHeaders = Array.from({ length: 12 }, (_, i) =>
    String(i + 1).padStart(2, "0")
  );

  const headRow1 = [
    { content: "Nº", rowSpan: 2, styles: { halign: "center" as const } },
    { content: "C.I.", rowSpan: 2 },
    { content: "STUDENT'S NAME", rowSpan: 2 },
    { content: "ATTENDANCE CONTROL", colSpan: 12, styles: { halign: "center" as const } },
    { content: "ORAL TEST", colSpan: 3, styles: { halign: "center" as const } },
    { content: "CLASS\n(10)", rowSpan: 2, styles: { halign: "center" as const } },
    { content: "ORAL\n(90)", rowSpan: 2, styles: { halign: "center" as const } },
    { content: "WRITTEN\n(100)", rowSpan: 2, styles: { halign: "center" as const } },
    { content: "LEVEL %", rowSpan: 2, styles: { halign: "center" as const } },
    { content: "ESTADO", rowSpan: 2, styles: { halign: "center" as const } },
  ];

  const headRow2 = [...attendanceHeaders, "1", "2", "3"];

  const body = [...data.students]
    .sort((a, b) => a.row_number - b.row_number || a.full_name.localeCompare(b.full_name))
    .map((student, index) => {
    const entry = data.entries[student.id];
    const oralTotal = entry
      ? sumOralTest(entry.class_perf_1, entry.class_perf_2, entry.class_perf_3)
      : null;
    const empty = blankTemplate ? "" : "—";

    return [
      String(index + 1),
      student.ci ?? empty,
      student.full_name,
      ...ATTENDANCE_FIELDS.map((field) =>
        !blankTemplate && entry?.[field] ? "✓" : ""
      ),
      blankTemplate ? "" : (entry?.class_perf_1 ?? empty),
      blankTemplate ? "" : (entry?.class_perf_2 ?? empty),
      blankTemplate ? "" : (entry?.class_perf_3 ?? empty),
      blankTemplate ? "" : (entry?.class_performance_score ?? empty),
      blankTemplate ? "" : (oralTotal ?? empty),
      blankTemplate ? "" : (entry?.final_written_grade ?? empty),
      blankTemplate
        ? ""
        : entry?.level_score_percent != null
          ? `${entry.level_score_percent}%`
          : empty,
      blankTemplate ? "" : resultLabel(entry?.result_status ?? null),
    ];
  });

  autoTable(doc, {
    startY: y,
    head: [headRow1, headRow2],
    body,
    theme: "grid",
    styles: {
      fontSize: 6,
      cellPadding: 0.8,
      lineColor: [203, 213, 225],
      lineWidth: 0.1,
      textColor: [15, 23, 42],
      valign: "middle",
    },
    headStyles: {
      fillColor: SLATE_800,
      textColor: [255, 255, 255],
      fontSize: 5.5,
      fontStyle: "bold",
      halign: "center",
    },
    columnStyles: {
      0: { halign: "center", cellWidth: 7 },
      1: { cellWidth: 14 },
      2: { cellWidth: 38 },
      3: { halign: "center", cellWidth: 5.5 },
      4: { halign: "center", cellWidth: 5.5 },
      5: { halign: "center", cellWidth: 5.5 },
      6: { halign: "center", cellWidth: 5.5 },
      7: { halign: "center", cellWidth: 5.5 },
      8: { halign: "center", cellWidth: 5.5 },
      9: { halign: "center", cellWidth: 5.5 },
      10: { halign: "center", cellWidth: 5.5 },
      11: { halign: "center", cellWidth: 5.5 },
      12: { halign: "center", cellWidth: 5.5 },
      13: { halign: "center", cellWidth: 5.5 },
      14: { halign: "center", cellWidth: 5.5 },
      15: { halign: "center", cellWidth: 7 },
      16: { halign: "center", cellWidth: 7 },
      17: { halign: "center", cellWidth: 7 },
      18: { halign: "center", cellWidth: 9 },
      19: { halign: "center", cellWidth: 9 },
      20: { halign: "center", cellWidth: 10 },
      21: { halign: "center", cellWidth: 10 },
      22: { halign: "center", cellWidth: 16 },
    },
    margin: { left: 8, right: 8 },
  });

  let finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 20;

  if (!blankTemplate && data.report.director_feedback_sent_at && data.report.director_feedback?.trim()) {
    let fbY = finalY + 4;
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...ACCENT);
    doc.text("RETROALIMENTACIÓN DEL DIRECTOR", 10, fbY);
    fbY += 4;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(51, 65, 85);
    doc.setFontSize(7);
    const fbLines = doc.splitTextToSize(data.report.director_feedback, pageWidth - 20);
    doc.text(fbLines, 10, fbY);
    finalY = fbY + fbLines.length * 3;
  }

  if (!blankTemplate && data.report.general_observations?.trim()) {
    let obsY = finalY + 4;
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PRIMARY);
    doc.text("OBSERVATIONS", 10, obsY);
    obsY += 4;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(51, 65, 85);
    doc.setFontSize(7);
    const lines = doc.splitTextToSize(data.report.general_observations, pageWidth - 20);
    doc.text(lines, 10, obsY);
  }

  const footerY = doc.internal.pageSize.getHeight() - 8;
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Centro Educativo Benjamin Franklin — Level Report", pageWidth / 2, footerY, {
    align: "center",
  });

  return Buffer.from(doc.output("arraybuffer"));
}

export function pdfResponse(buffer: Buffer, filename: string): Response {
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
