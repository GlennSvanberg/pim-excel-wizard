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

const EXTRA_DELIMITERS = ["§", "|"];

function sniffDelimiter(sample: string): string | undefined {
  // Count occurrences of each candidate in the first few lines
  const lines = sample.split(/\r?\n/).filter(Boolean).slice(0, 10);
  if (lines.length < 2) return undefined;

  let best: { delim: string; score: number } | undefined;

  for (const delim of EXTRA_DELIMITERS) {
    const counts = lines.map((line) => line.split(delim).length - 1);
    const first = counts[0];
    // A valid delimiter appears consistently (>0) across all sampled lines
    if (first > 0 && counts.every((c) => c === first)) {
      if (!best || first > best.score) {
        best = { delim, score: first };
      }
    }
  }

  return best?.delim;
}

export function parseCSV(file: File, customDelimiter?: string): Promise<ParseResult> {
  return new Promise((resolve, reject) => {
    const run = (delimiter?: string) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: false,
        delimiter: delimiter || undefined,
        complete(results) {
          const headers = results.meta.fields || [];
          const det = results.meta.delimiter;
          const data = results.data as Record<string, string>[];
          const rows = data.map((row) => headers.map((h) => row[h] ?? ""));
          resolve({ headers, rows, rowCount: rows.length, delimiter: det });
        },
        error(err: Error) {
          reject(err);
        },
      });
    };

    if (customDelimiter) {
      run(customDelimiter);
      return;
    }

    // Pre-sniff for exotic delimiters by reading a small sample
    const reader = new FileReader();
    reader.onload = () => {
      const sample = (reader.result as string).slice(0, 8192);
      const sniffed = sniffDelimiter(sample);
      run(sniffed);
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file.slice(0, 8192));
  });
}
