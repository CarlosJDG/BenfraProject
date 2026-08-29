import fs from "fs";
import path from "path";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { TAGLINE } from "@/lib/program-groups";
import { pdfResponse } from "@/lib/generate-report-pdf";
import type { AcademicRecord } from "@/lib/student-academic";

const BLACK: [number, number, number] = [0, 0, 0];
const RIF = "J-501789495";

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

/**
 * Plantilla real: CERTIFICACIÓN DE APROBACIÓN (Intermedio-Avanzado / Avanzado).
 * Texto en negro + logo (pedido del cliente).
 */
export function generateAcademicRecordPdf(
  record: AcademicRecord,
  studentName: string,
  documentId: string
): Buffer {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "letter" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 18;
  const contentW = pageWidth - margin * 2;
  let y = 14;

  const logo = loadLogoDataUrl();
  if (logo) {
    doc.addImage(logo, "JPEG", pageWidth / 2 - 14, y, 28, 28);
    y += 32;
  }

  doc.setTextColor(...BLACK);
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text("CERTIFICACIÓN DE APROBACIÓN DE NIVELES", pageWidth / 2, y, { align: "center" });
  y += 10;

  const legal = [
    `Quién suscribe CENTRO EDUCATIVO BENJAMIN FRANKLIN Rif: ${RIF}, hace constar que el (la) estudiante: ${studentName.toUpperCase()} portador (a) de la cédula de identidad número ${documentId}; ha alcanzado las competencias lingüísticas del idioma necesarias para aprobar el curso de ${record.courseTitle} equivalente al ${record.mcerLabel} según el Marco Común Europeo de Referencia para las Lenguas (MCER), cursando satisfactoriamente ${record.levelsCountPhrase} niveles correspondientes al mismo con las siguientes puntuaciones:`,
  ].join(" ");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...BLACK);
  const legalLines = doc.splitTextToSize(legal, contentW);
  doc.text(legalLines, margin, y);
  y += legalLines.length * 4.6 + 6;

  const tableBody = record.rows.map((row) => [
    String(row.displayLevel),
    row.score != null ? `${row.score}%` : "%",
    row.cefr,
  ]);

  const headStyles = {
    fillColor: [255, 255, 255] as [number, number, number],
    textColor: BLACK,
    fontStyle: "bold" as const,
    halign: "center" as const,
    lineWidth: 0.3,
    lineColor: BLACK,
  };
  const bodyStyles = {
    fontSize: 9,
    cellPadding: 2,
    halign: "center" as const,
    textColor: BLACK,
    lineWidth: 0.3,
    lineColor: BLACK,
  };

  if (record.trackId === "intermedio-avanzado") {
    const first = tableBody.slice(0, 9);
    const second = tableBody.slice(9);

    autoTable(doc, {
      startY: y,
      head: [["NIVEL", "PUNTUACIÓN", "CEFR"]],
      body: first,
      theme: "grid",
      headStyles,
      styles: bodyStyles,
      margin: { left: margin, right: margin },
    });

    y = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable?.finalY ?? y) + 6;

    autoTable(doc, {
      startY: y,
      head: [["NIVEL", "PUNTUACIÓN", "CEFR"]],
      body: second,
      theme: "grid",
      headStyles,
      styles: bodyStyles,
      margin: { left: margin, right: margin },
    });
  } else {
    autoTable(doc, {
      startY: y,
      head: [["NIVEL", "PUNTUACIÓN", "CEFR"]],
      body: tableBody,
      theme: "grid",
      headStyles,
      styles: { ...bodyStyles, fontSize: 10, cellPadding: 2.5 },
      margin: { left: margin + 30, right: margin + 30 },
    });
  }

  y = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable?.finalY ?? y) + 4;

  autoTable(doc, {
    startY: y,
    body: [["PROMEDIO", record.average != null ? `${record.average}%` : ""]],
    theme: "grid",
    styles: {
      fontSize: 10,
      cellPadding: 3,
      fontStyle: "bold",
      halign: "center",
      textColor: BLACK,
      lineWidth: 0.3,
      lineColor: BLACK,
    },
    columnStyles: {
      0: { cellWidth: 50 },
      1: { cellWidth: 40 },
    },
    margin: { left: margin + 40, right: margin + 40 },
  });

  const footerY = doc.internal.pageSize.getHeight() - 16;
  doc.setFontSize(8);
  doc.setTextColor(...BLACK);
  doc.setFont("helvetica", "italic");
  doc.text(TAGLINE, pageWidth / 2, footerY, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("Centro Educativo Benjamin Franklin", pageWidth / 2, footerY + 5, { align: "center" });

  return Buffer.from(doc.output("arraybuffer"));
}

export function academicRecordPdfFilename(trackId: string, documentId: string): string {
  const prefix =
    trackId === "avanzado"
      ? "Certificacion-Aprobacion-Avanzado"
      : "Certificacion-Aprobacion-Intermedio-Avanzado";
  return `${prefix}-${documentId}.pdf`;
}

export { pdfResponse };
