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
      /** When multiple paths were passed and only one is shown in the converter (installer "open converter" mode). */
      extraDroppedFiles?: number;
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
 * behavior depends on the Windows installer preference (`DropLaunchMode` in the registry):
 * - `openExcel` (default): convert each CSV to .xlsx beside the source; if all succeed, open in the
 *   default app and return `opened`; otherwise preview + banner.
 * - `openConverter`: load the first successfully parsed file into the UI only (no auto-save / open).
 */
export async function runDesktopLaunchBootstrap(): Promise<DesktopLaunchBootstrap> {
  const paths = await invoke<string[]>("get_launch_paths");
  if (paths.length === 0) return { status: "skipped" };

  const mode = await invoke<string>("get_drop_launch_mode");
  if (mode === "openConverter") {
    return runConverterLaunchFromPaths(paths);
  }
  return runExcelLaunchFromPaths(paths);
}

async function runConverterLaunchFromPaths(paths: string[]): Promise<DesktopLaunchBootstrap> {
  const failureMessages: string[] = [];
  let previewFile: File | null = null;
  let previewData: ParseResult | null = null;
  let previewFromFirstPath = false;

  for (let i = 0; i < paths.length; i++) {
    const inputPath = paths[i]!;
    if (previewFile) {
      failureMessages.push(`${inputPath}: skipped (converter shows one file at a time)`);
      continue;
    }
    try {
      const bytes = await readFile(inputPath);
      const text = decodeCsvFileBytes(bytes);
      const name = await basename(inputPath);
      const file = new File([text], name, { type: "text/csv" });
      const data = await parseCSV(file);
      previewFile = file;
      previewData = data;
      previewFromFirstPath = i === 0;
    } catch (e) {
      console.error(e);
      failureMessages.push(`${inputPath}: ${formatErr(e)}`);
    }
  }

  if (previewFile && previewData) {
    const extraDroppedFiles =
      previewFromFirstPath && paths.length > 1 ? paths.length - 1 : undefined;
    return {
      status: "ok",
      previewFile,
      data: previewData,
      savedPaths: [],
      failureMessages,
      ...(extraDroppedFiles !== undefined ? { extraDroppedFiles } : {}),
    };
  }

  return {
    status: "error",
    message:
      failureMessages.length > 0
        ? failureMessages.join("\n")
        : "Could not load the provided file(s).",
    attemptedPaths: paths,
  };
}

async function runExcelLaunchFromPaths(paths: string[]): Promise<DesktopLaunchBootstrap> {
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
