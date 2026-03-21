import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, ShieldCheck } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import FileStats from "@/components/FileStats";
import PreviewTable from "@/components/PreviewTable";
import DelimiterOverride from "@/components/DelimiterOverride";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { parseCSV, type ParseResult } from "@/lib/csv-parser";
import { generateExcel } from "@/lib/excel-generator";

const reveal = {
  hidden: { opacity: 0, y: 16, filter: "blur(4px)" },
  visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] } },
};

export default function Index() {
  const [file, setFile] = useState<File | null>(null);
  const [data, setData] = useState<ParseResult | null>(null);
  const [parsing, setParsing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [customDelimiter, setCustomDelimiter] = useState<string>("");

  const doParse = useCallback(async (f: File, delimiter?: string) => {
    setData(null);
    setError(null);
    setParsing(true);
    try {
      const result = await parseCSV(f, delimiter || undefined);
      setData(result);
    } catch {
      setError("Failed to parse file. Please check the format and try again.");
    } finally {
      setParsing(false);
    }
  }, []);

  const handleFile = useCallback(async (f: File) => {
    setFile(f);
    setCustomDelimiter("");
    await doParse(f);
  }, [doParse]);

  const handleDelimiterChange = useCallback(async (delimiter: string) => {
    setCustomDelimiter(delimiter);
    if (file) {
      await doParse(file, delimiter);
    }
  }, [file, doParse]);

  const handleDownload = useCallback(async () => {
    if (!data) return;
    setGenerating(true);
    setProgress(0);
    try {
      await generateExcel(data, setProgress);
    } catch {
      setError("Failed to generate Excel file.");
    } finally {
      setGenerating(false);
    }
  }, [data]);

  return (
    <div className="mx-auto min-h-screen max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <motion.header
        initial="hidden"
        animate="visible"
        variants={reveal}
        className="mb-10 space-y-2"
      >
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          CSV to Excel Transformer
        </h1>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <ShieldCheck className="h-4 w-4" />
          Data never leaves your browser
        </p>
      </motion.header>

      {/* Dropzone */}
      <motion.div initial="hidden" animate="visible" variants={reveal}>
        <Dropzone onFile={handleFile} currentFile={file} />
      </motion.div>

      {parsing && (
        <p className="mt-4 text-center text-sm text-muted-foreground animate-pulse">
          Parsing file…
        </p>
      )}

      {error && (
        <p className="mt-4 text-center text-sm text-destructive">{error}</p>
      )}

      <AnimatePresence>
        {data && (
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
            className="mt-8 space-y-6"
          >
            {/* Stats + Delimiter Override */}
            <motion.div variants={reveal} className="space-y-3">
              <FileStats
                rowCount={data.rowCount}
                columnCount={data.headers.length}
                delimiter={data.delimiter}
              />
              <DelimiterOverride
                detectedDelimiter={data.delimiter}
                customDelimiter={customDelimiter}
                onDelimiterChange={handleDelimiterChange}
              />
            </motion.div>

            {/* Preview */}
            <motion.div variants={reveal}>
              <PreviewTable headers={data.headers} rows={data.rows} />
            </motion.div>

            {/* Download */}
            <motion.div variants={reveal} className="space-y-3">
              {generating && (
                <div className="space-y-1">
                  <Progress value={progress} className="h-2" />
                  <p className="text-xs text-muted-foreground text-center tabular-nums">
                    Generating… {Math.round(progress)}%
                  </p>
                </div>
              )}
              <Button
                size="lg"
                onClick={handleDownload}
                disabled={generating}
                className="w-full active:scale-[0.98] transition-transform"
              >
                <Download className="mr-2 h-4 w-4" />
                {generating ? "Generating…" : "Download Excel"}
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
