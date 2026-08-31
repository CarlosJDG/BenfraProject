import * as XLSX from "xlsx";

export type ParsedSheet = {
  headers: string[];
  rows: Record<string, string>[];
};

function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

export async function parseSpreadsheetFile(file: File): Promise<ParsedSheet> {
  const buffer = await file.arrayBuffer();
  const name = file.name.toLowerCase();

  if (name.endsWith(".csv")) {
    const text = new TextDecoder("utf-8").decode(buffer).replace(/^\uFEFF/, "");
    const workbook = XLSX.read(text, { type: "string" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    return sheetToRecords(sheet);
  }

  const workbook = XLSX.read(buffer, { type: "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return sheetToRecords(sheet);
}

function findHeaderRowIndex(matrix: (string | number | null | undefined)[][]): number {
  for (let i = 0; i < Math.min(matrix.length, 40); i++) {
    const headers = (matrix[i] ?? []).map(normalizeHeader);
    const hasNombre = headers.includes("nombre");
    const hasEmail = headers.includes("email");
    const hasDocumento = headers.includes("documento");
    if (hasNombre && (hasEmail || hasDocumento)) return i;
  }
  return 0;
}

function sheetToRecords(sheet: XLSX.WorkSheet): ParsedSheet {
  const matrix = XLSX.utils.sheet_to_json<(string | number | null | undefined)[]>(sheet, {
    header: 1,
    defval: "",
    blankrows: false,
  });

  if (!matrix.length) {
    return { headers: [], rows: [] };
  }

  const headerRowIndex = findHeaderRowIndex(matrix);
  const rawHeaders = (matrix[headerRowIndex] ?? []).map(normalizeHeader);
  const headers = rawHeaders.filter(Boolean);
  const rows: Record<string, string>[] = [];

  for (const line of matrix.slice(headerRowIndex + 1)) {
    if (!line || !line.some((cell) => String(cell ?? "").trim())) continue;
    const record: Record<string, string> = {};
    rawHeaders.forEach((header, index) => {
      if (!header) return;
      record[header] = String(line[index] ?? "").trim();
    });
    if (!Object.values(record).some(Boolean)) continue;
    rows.push(record);
  }

  return { headers, rows };
}

export function pick(row: Record<string, string>, keys: string[]): string {
  for (const key of keys) {
    const value = row[key];
    if (value) return value;
  }
  return "";
}
