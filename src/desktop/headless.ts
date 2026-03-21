import { invoke } from "@tauri-apps/api/core";
import { basename, dirname, join } from "@tauri-apps/api/path";
import { readTextFile, writeFile } from "@tauri-apps/plugin-fs";
import { exit } from "@tauri-apps/plugin-process";
import { buildExcelBuffer } from "@/lib/excel-generator";
import { parseCSVText } from "@/lib/csv-parser";

/**
 * If the app was started with file path args, convert each to .xlsx beside the source and exit.
 * @returns true when the UI should not mount (CLI path handled or process exiting).
 */
export async function runHeadlessCliConvert(): Promise<boolean> {
  const paths = await invoke<string[]>("get_launch_paths");
  if (paths.length === 0) return false;

  let ok = true;
  for (const inputPath of paths) {
    try {
      const text = await readTextFile(inputPath);
      const data = await parseCSVText(text);
      const buf = await buildExcelBuffer(data, () => {});
      const dir = await dirname(inputPath);
      const base = await basename(inputPath);
      const stem = base.replace(/\.csv$/i, "") || "export";
      const outPath = await join(dir, `${stem}.xlsx`);
      await writeFile(outPath, buf);
    } catch (e) {
      console.error(e);
      ok = false;
    }
  }

  await exit(ok ? 0 : 1);
  return true;
}
