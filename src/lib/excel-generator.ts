import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import type { ParseResult } from "./csv-parser";

const CHUNK_SIZE = 5000;

export async function buildExcelBuffer(
  data: ParseResult,
  onProgress: (pct: number) => void
): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Data");

  sheet.addRow(data.headers);

  const headerRow = sheet.getRow(1);
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1F3864" },
    };
    cell.alignment = { vertical: "middle", horizontal: "left" };
  });

  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: data.headers.length },
  };

  sheet.views = [{ state: "frozen" as const, ySplit: 1 }];

  const total = data.rows.length;
  for (let i = 0; i < total; i += CHUNK_SIZE) {
    const chunk = data.rows.slice(i, i + CHUNK_SIZE);
    chunk.forEach((row) => sheet.addRow(row));
    onProgress(Math.min(((i + CHUNK_SIZE) / total) * 100, 100));
    await new Promise((r) => setTimeout(r, 0));
  }

  const scanCount = Math.min(data.rows.length, 100);
  data.headers.forEach((header, idx) => {
    let maxLen = header.length;
    for (let r = 0; r < scanCount; r++) {
      const val = data.rows[r][idx];
      if (val && val.length > maxLen) maxLen = val.length;
    }
    sheet.getColumn(idx + 1).width = Math.max(10, Math.min(maxLen + 2, 50));
  });

  onProgress(100);

  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer);
}

export async function downloadExcelInBrowser(
  data: ParseResult,
  onProgress: (pct: number) => void,
  filename = "export.xlsx"
): Promise<void> {
  const buf = await buildExcelBuffer(data, onProgress);
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  saveAs(blob, filename);
}
