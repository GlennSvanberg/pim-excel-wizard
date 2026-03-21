import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import type { ParseResult } from "./csv-parser";

const CHUNK_SIZE = 5000;

export async function generateExcel(
  data: ParseResult,
  onProgress: (pct: number) => void
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Data");

  // Add header row
  sheet.addRow(data.headers);

  // Style header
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

  // Auto-filters
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: data.headers.length },
  };

  // Freeze top row
  sheet.views = [{ state: "frozen" as const, ySplit: 1 }];

  // Add rows in chunks with progress
  const total = data.rows.length;
  for (let i = 0; i < total; i += CHUNK_SIZE) {
    const chunk = data.rows.slice(i, i + CHUNK_SIZE);
    chunk.forEach((row) => sheet.addRow(row));
    onProgress(Math.min(((i + CHUNK_SIZE) / total) * 100, 100));
    // Yield to UI thread
    await new Promise((r) => setTimeout(r, 0));
  }

  // Auto-size columns (scan first 100 rows)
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
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  saveAs(blob, "export.xlsx");
}
