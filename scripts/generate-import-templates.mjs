/**
 * Genera plantillas Excel oficiales Benfra para carga masiva.
 * Ejecutar: npm run templates:generate
 */
import ExcelJS from "exceljs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, "..", "public", "plantillas");

const C = {
  primary: "FF1E3A5F",
  primaryLight: "FF2D5280",
  primaryDark: "FF0F2440",
  accent: "FFC8102E",
  accentSoft: "FFFDE8EC",
  gold: "FFD4A843",
  goldSoft: "FFFAF3E0",
  white: "FFFFFFFF",
  slate: "FF64748B",
  slateLight: "FFF1F5F9",
  border: "FFCBD5E1",
  required: "FFC8102E",
  optional: "FF2D5280",
};

function fill(cell, argb) {
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb } };
}

function borderThin(cell) {
  cell.border = {
    top: { style: "thin", color: { argb: C.border } },
    left: { style: "thin", color: { argb: C.border } },
    bottom: { style: "thin", color: { argb: C.border } },
    right: { style: "thin", color: { argb: C.border } },
  };
}

function mergeTitle(sheet, range, value, { bg, fg, size = 16, bold = true }) {
  sheet.mergeCells(range);
  const cell = sheet.getCell(range.split(":")[0]);
  cell.value = value;
  cell.font = { name: "Calibri", size, bold, color: { argb: fg } };
  cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  fill(cell, bg);
  return cell;
}

function addBrandHeader(sheet, colCount, title, subtitle) {
  const lastCol = String.fromCharCode(64 + colCount);
  sheet.getRow(1).height = 36;
  mergeTitle(sheet, `A1:${lastCol}1`, "BENFRA ENGLISH", {
    bg: C.primaryDark,
    fg: C.white,
    size: 20,
  });
  sheet.getRow(2).height = 28;
  mergeTitle(sheet, `A2:${lastCol}2`, title, {
    bg: C.primary,
    fg: C.white,
    size: 13,
  });
  sheet.getRow(3).height = 6;
  mergeTitle(sheet, `A3:${lastCol}3`, "", { bg: C.gold, fg: C.gold, size: 8 });
  sheet.getRow(4).height = 22;
  mergeTitle(sheet, `A4:${lastCol}4`, subtitle, {
    bg: C.goldSoft,
    fg: C.primaryDark,
    size: 11,
    bold: false,
  });
}

function addInstructions(sheet, colCount, lines) {
  const lastCol = String.fromCharCode(64 + colCount);
  let row = 5;
  for (const line of lines) {
    sheet.getRow(row).height = line.height ?? 20;
    mergeTitle(sheet, `A${row}:${lastCol}${row}`, line.text, {
      bg: line.bg ?? C.slateLight,
      fg: line.fg ?? C.primaryDark,
      size: line.size ?? 10,
      bold: line.bold ?? false,
    });
    row += 1;
  }
  return row;
}

function addColumnHeaders(sheet, row, columns) {
  sheet.getRow(row).height = 26;
  columns.forEach((col, index) => {
    const cell = sheet.getRow(row).getCell(index + 1);
    cell.value = col.label;
    cell.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: { argb: C.white },
    };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    fill(cell, col.required ? C.primaryLight : C.primary);
    borderThin(cell);
    sheet.getColumn(index + 1).width = col.width;
  });
  return row;
}

function addDataRows(sheet, startRow, colCount, count = 40) {
  for (let r = startRow; r < startRow + count; r += 1) {
    sheet.getRow(r).height = 22;
    for (let c = 1; c <= colCount; c += 1) {
      const cell = sheet.getRow(r).getCell(c);
      cell.value = "";
      cell.font = { name: "Calibri", size: 11, color: { argb: "FF1E293B" } };
      cell.alignment = { vertical: "middle", horizontal: "left" };
      fill(cell, r % 2 === 0 ? C.white : C.slateLight);
      borderThin(cell);
    }
  }
}

function addLegend(sheet, row, colCount) {
  const lastCol = String.fromCharCode(64 + colCount);
  sheet.getRow(row).height = 18;
  mergeTitle(sheet, `A${row}:${lastCol}${row}`, "● Obligatorio   ○ Opcional   — No modifique los nombres de las columnas (fila marcada)", {
    bg: C.accentSoft,
    fg: C.primaryDark,
    size: 9,
    bold: false,
  });
}

async function buildTeachersWorkbook() {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Benfra English";
  wb.created = new Date();

  const sheet = wb.addWorksheet("Profesores", {
    views: [{ state: "frozen", ySplit: 10, activeCell: "A11" }],
  });

  const columns = [
    { label: "nombre", width: 32, required: true },
    { label: "email", width: 34, required: true },
    { label: "contraseña", width: 22, required: false },
  ];

  addBrandHeader(
    sheet,
    columns.length,
    "Plantilla oficial — Profesores",
    "Carga masiva compatible con el panel del director · Formato estándar Benfra"
  );

  addInstructions(sheet, columns.length, [
    {
      text: "INSTRUCCIONES: Complete una fila por profesor a partir de la fila 11. Columnas obligatorias: nombre y email.",
      bold: true,
      bg: C.white,
    },
    {
      text: "La contraseña es opcional (mín. 8 caracteres). Si la deja vacía, el sistema generará una automáticamente.",
      bg: C.white,
    },
    {
      text: "No borre ni renombre la fila de encabezados (nombre · email · contraseña). Puede eliminar filas vacías sobrantes.",
      bg: C.white,
    },
    {
      text: "Suba este archivo en Director → Profesores → «Cargar lista».",
      bg: C.goldSoft,
      bold: true,
    },
  ]);

  addLegend(sheet, 9, columns.length);
  const headerRow = addColumnHeaders(sheet, 10, columns);
  addDataRows(sheet, headerRow + 1, columns.length);

  sheet.getCell("A10").note = "Encabezado fijo — no modificar";
  return wb;
}

async function buildStudentsWorkbook() {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Benfra English";
  wb.created = new Date();

  const sheet = wb.addWorksheet("Estudiantes", {
    views: [{ state: "frozen", ySplit: 12, activeCell: "A13" }],
  });

  const columns = [
    { label: "documento", width: 18, required: true },
    { label: "nombres", width: 22, required: true },
    { label: "apellido_paterno", width: 18, required: true },
    { label: "apellido_materno", width: 18, required: false },
    { label: "telefono", width: 18, required: false },
    { label: "programa", width: 28, required: false },
    { label: "nivel", width: 10, required: false },
    { label: "horario", width: 24, required: false },
  ];

  addBrandHeader(
    sheet,
    columns.length,
    "Plantilla oficial — Estudiantes",
    "Carga masiva compatible con grupos e importación general · Formato estándar Benfra"
  );

  addInstructions(sheet, columns.length, [
    {
      text: "INSTRUCCIONES: Complete una fila por estudiante a partir de la fila 13. Obligatorios: documento, nombres y apellido_paterno.",
      bold: true,
      bg: C.white,
    },
    {
      text: "El nombre en el reporte se forma juntos: nombres + apellido paterno + apellido materno (ej. Roberto José Paz Delgado).",
      bg: C.white,
    },
    {
      text: "Desde el detalle de un grupo: documento, nombres, apellidos y teléfono (opcional). El grupo se asigna automáticamente.",
      bg: C.white,
    },
    {
      text: "Importación general: incluya programa, nivel y horario exactos del grupo existente, o deje esas columnas vacías si carga desde un grupo.",
      bg: C.white,
    },
    {
      text: "Programas válidos: english_for_kids · english_junior · english_for_teens · english_for_teens_and_adults · english_advanced",
      bg: C.goldSoft,
      size: 9,
    },
    {
      text: "Ejemplo horario: 04:30pm – 05:40pm  |  Ejemplo nivel: 3  |  Suba en Director → Grupo → «Cargar lista»",
      bg: C.goldSoft,
      bold: true,
      size: 9,
    },
  ]);

  addLegend(sheet, 11, columns.length);
  const headerRow = addColumnHeaders(sheet, 12, columns);
  addDataRows(sheet, headerRow + 1, columns.length);

  sheet.getCell("A12").note = "Encabezado fijo — no modificar";
  return wb;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const teachers = await buildTeachersWorkbook();
  await teachers.xlsx.writeFile(path.join(OUT_DIR, "benfra-profesores.xlsx"));

  const students = await buildStudentsWorkbook();
  await students.xlsx.writeFile(path.join(OUT_DIR, "benfra-estudiantes.xlsx"));

  console.log("Plantillas generadas en public/plantillas/");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
