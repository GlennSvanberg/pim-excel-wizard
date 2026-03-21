import Papa from "papaparse";

export interface ParseResult {
  headers: string[];
  rows: string[][];
  rowCount: number;
  delimiter: string;
}

const DELIMITER_LABELS: Record<string, string> = {
  ",": "comma ,",
  ";": "semicolon ;",
  "|": "pipe |",
  "\t": "tab ↹",
};

export function getDelimiterLabel(delimiter: string): string {
  return DELIMITER_LABELS[delimiter] || `"${delimiter}"`;
}

export function parseCSV(file: File, customDelimiter?: string): Promise<ParseResult> {
  return new Promise((resolve, reject) => {
    const config: Papa.ParseConfig = {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false,
      complete(results) {
        const headers = results.meta.fields || [];
        const delimiter = results.meta.delimiter;
        const data = results.data as Record<string, string>[];
        const rows = data.map((row) => headers.map((h) => row[h] ?? ""));
        resolve({ headers, rows, rowCount: rows.length, delimiter });
      },
      error(err) {
        reject(err);
      },
    };
    if (customDelimiter) {
      config.delimiter = customDelimiter;
    }
    Papa.parse(file, config);
  });
}
