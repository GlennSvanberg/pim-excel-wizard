import { invoke } from "@tauri-apps/api/core";
import { basename, dirname, join } from "@tauri-apps/api/path";
import { readFile, writeFile } from "@tauri-apps/plugin-fs";
import { openPath } from "@tauri-apps/plugin-opener";
import { buildExcelBuffer } from "@/lib/excel-generator";
import { parseCSV, type ParseResult } from "@/lib/csv-parser";
import { decodeCsvFileBytes } from "@/lib/decode-csv-text";

export type DesktopLaunchBootstrap =
  | { status: "skipped" }
  /** Full success: workbooks written and opened with the default app; UI exits immediately. */
  | { status: "opened"; savedPaths: string[] }
  | {
      status: "ok";
      previewFile: File;
      data: ParseResult;
      savedPaths: string[];
      failureMessages: string[];
    }
  | {
      status: "error";
      message: string;
      attemptedPaths: string[];
    };

function formatErr(e: unknown): string {
  if (e instanceof Error) return e.message;
  return String(e);
}

/**
 * When the app was started with file path args (e.g. Open With / drop on shortcut),
 * convert each CSV to .xlsx beside the source. If every file converts successfully,
 * opens each workbook with the OS default app and returns `opened` (no converter UI).
 * Partial failures keep the previous preview + banner behavior.
 */
export async function runDesktopLaunchBootstrap(): Promise<DesktopLaunchBootstrap> {
  const paths = await invoke<string[]>("get_launch_paths");
  if (paths.length === 0) return { status: "skipped" };

  const savedPaths: string[] = [];
  const failureMessages: string[] = [];
  let previewFile: File | null = null;
  let previewData: ParseResult | null = null;

  for (const inputPath of paths) {
    try {
      const bytes = await readFile(inputPath);
      const text = decodeCsvFileBytes(bytes);
      const name = await basename(inputPath);
      const file = new File([text], name, { type: "text/csv" });
      const data = await parseCSV(file);
      const buf = await buildExcelBuffer(data, () => {});
      const dir = await dirname(inputPath);
      const base = await basename(inputPath);
      const stem = base.replace(/\.csv$/i, "") || "export";
      const outPath = await join(dir, `${stem}.xlsx`);
      await writeFile(outPath, buf);
      savedPaths.push(outPath);
      if (!previewFile) {
        previewFile = file;
        previewData = data;
      }
    } catch (e) {
      console.error(e);
      failureMessages.push(`${inputPath}: ${formatErr(e)}`);
    }
  }

  if (previewFile && previewData) {
    if (failureMessages.length === 0) {
      try {
        for (const p of savedPaths) {
          await openPath(p);
        }
        return { status: "opened", savedPaths };
      } catch (e) {
        failureMessages.push(`Open in default app: ${formatErr(e)}`);
      }
    }
    return {
      status: "ok",
      previewFile,
      data: previewData,
      savedPaths,
      failureMessages,
    };
  }

  return {
    status: "error",
    message:
      failureMessages.length > 0
        ? failureMessages.join("\n")
        : "Could not convert the provided file(s).",
    attemptedPaths: paths,
  };
}
