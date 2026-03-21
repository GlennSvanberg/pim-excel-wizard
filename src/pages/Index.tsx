import { useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, ShieldCheck, FileSpreadsheet } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import FileStats from "@/components/FileStats";
import PreviewTable from "@/components/PreviewTable";
import DelimiterOverride from "@/components/DelimiterOverride";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { parseCSV, type ParseResult } from "@/lib/csv-parser";
import { generateExcel } from "@/lib/excel-generator";

const reveal = {
  hidden: { opacity: 0, y: 12, filter: "blur(4px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

export default function Index() {
  const [file, setFile] = useState<File | null>(null);
  const [data, setData] = useState<ParseResult | null>(null);
  const [parsing, setParsing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [customDelimiter, setCustomDelimiter] = useState<string>("");
  const [isDraggingGlobal, setIsDraggingGlobal] = useState(false);
  const dragCounter = useRef(0);

  const handleGlobalDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current++;
    if (dragCounter.current === 1) setIsDraggingGlobal(true);
  }, []);

  const handleGlobalDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current--;
    if (dragCounter.current === 0) setIsDraggingGlobal(false);
  }, []);

  const handleGlobalDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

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

  const handleFile = useCallback(
    async (f: File) => {
      setFile(f);
      setCustomDelimiter("");
      await doParse(f);
    },
    [doParse]
  );

  const handleGlobalDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      dragCounter.current = 0;
      setIsDraggingGlobal(false);
      const f = e.dataTransfer.files[0];
      if (f) handleFile(f);
    },
    [handleFile]
  );

  const handleDelimiterChange = useCallback(
    async (delimiter: string) => {
      setCustomDelimiter(delimiter);
      if (file) {
        await doParse(file, delimiter);
      }
    },
    [file, doParse]
  );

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

  /* ── Empty state: full-page dropzone ── */
  if (!data) {
    return (
      <div className="flex h-screen flex-col">
        {/* Compact header */}
        <motion.header
          initial="hidden"
          animate="visible"
          variants={reveal}
          className="flex items-center justify-between border-b border-border/50 px-6 py-4"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
              <FileSpreadsheet className="h-4 w-4 text-primary" />
            </div>
            <h1 className="text-base font-semibold tracking-tight text-foreground">
              CSV to Excel
            </h1>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" />
            Data never leaves your browser
          </p>
        </motion.header>

        {/* Full-page dropzone */}
        <motion.div
          initial="hidden"
          animate="visible"
          variants={reveal}
          className="flex-1"
        >
          <Dropzone onFile={handleFile} currentFile={file} fullPage />
        </motion.div>

        {error && (
          <p className="px-6 py-3 text-center text-sm text-destructive">{error}</p>
        )}
      </div>
    );
  }

  /* ── Data loaded: toolbar + table layout ── */
  return (
    <div
      className="relative flex h-screen flex-col overflow-hidden"
      onDragEnter={handleGlobalDragEnter}
      onDragLeave={handleGlobalDragLeave}
      onDragOver={handleGlobalDragOver}
      onDrop={handleGlobalDrop}
    >
      {/* Drag overlay */}
      <AnimatePresence>
        {isDraggingGlobal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm border-2 border-dashed border-primary/50 rounded-lg"
          >
            <p className="text-lg font-medium text-primary">Drop file to replace</p>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Top bar */}
      <motion.div
        initial="hidden"
        animate="visible"
        variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
        className="shrink-0 border-b border-border/50"
      >
        {/* Row 1: Header + download */}
        <motion.div
          variants={reveal}
          className="flex items-center justify-between gap-4 px-6 py-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <FileSpreadsheet className="h-4 w-4 text-primary" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold tracking-tight text-foreground truncate">
                {file?.name || "CSV to Excel"}
              </h1>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <ShieldCheck className="h-3 w-3 shrink-0" />
                Client-side only
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Replace file */}
            <Dropzone onFile={handleFile} currentFile={file} compact />

            {/* Download */}
            {generating ? (
              <div className="flex items-center gap-3 min-w-[200px]">
                <Progress value={progress} className="h-2 flex-1" />
                <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                  {Math.round(progress)}%
                </span>
              </div>
            ) : (
              <Button
                onClick={handleDownload}
                className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground active:scale-[0.97] transition-all"
              >
                <Download className="h-4 w-4" />
                Download .xlsx
              </Button>
            )}
          </div>
        </motion.div>

        {/* Row 2: Stats + delimiter */}
        <motion.div
          variants={reveal}
          className="flex items-center gap-4 px-6 py-2.5 bg-secondary/30"
        >
          <FileStats
            rowCount={data!.rowCount}
            columnCount={data!.headers.length}
            delimiter={data!.delimiter}
          />
          <div className="h-6 w-px bg-border" />
          <DelimiterOverride
            detectedDelimiter={data!.delimiter}
            customDelimiter={customDelimiter}
            onDelimiterChange={handleDelimiterChange}
          />
        </motion.div>
      </motion.div>

      {error && (
        <p className="px-6 py-2 text-center text-sm text-destructive">{error}</p>
      )}

      {parsing && (
        <p className="px-6 py-4 text-center text-sm text-muted-foreground animate-pulse">
          Re-parsing file…
        </p>
      )}

      {/* Table fills remaining space */}
      {data && (
        <motion.div
          initial="hidden"
          animate="visible"
          variants={reveal}
          className="flex-1 overflow-hidden"
        >
          <PreviewTable headers={data.headers} rows={data.rows} />
        </motion.div>
      )}
    </div>
  );
}
