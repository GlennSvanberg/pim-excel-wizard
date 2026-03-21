import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  MonitorDown,
  ShieldCheck,
  X,
} from "lucide-react";
import Dropzone from "@/components/Dropzone";
import FileStats from "@/components/FileStats";
import PreviewTable from "@/components/PreviewTable";
import DelimiterOverride from "@/components/DelimiterOverride";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { DesktopLaunchBootstrap } from "@/desktop/launch-bootstrap";
import { parseCSV, type ParseResult } from "@/lib/csv-parser";
import { downloadExcelInBrowser } from "@/lib/excel-generator";
import { isTauriApp } from "@/lib/is-tauri";

const isTauri = isTauriApp();
const desktopDownloadUrl = import.meta.env.VITE_DESKTOP_DOWNLOAD_URL;
const showDesktopDownload = !isTauri && !!desktopDownloadUrl;

const reveal = {
  hidden: { opacity: 0, y: 12, filter: "blur(4px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

type IndexProps = {
  desktopLaunch?: DesktopLaunchBootstrap;
};

export default function Index({ desktopLaunch }: IndexProps) {
  const [file, setFile] = useState<File | null>(() =>
    desktopLaunch?.status === "ok" ? desktopLaunch.previewFile : null,
  );
  const [data, setData] = useState<ParseResult | null>(() =>
    desktopLaunch?.status === "ok" ? desktopLaunch.data : null,
  );
  const [parsing, setParsing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(() =>
    desktopLaunch?.status === "error" ? desktopLaunch.message : null,
  );
  const [launchBannerOpen, setLaunchBannerOpen] = useState(() => {
    if (desktopLaunch?.status !== "ok") return false;
    return (
      desktopLaunch.savedPaths.length > 0 ||
      desktopLaunch.failureMessages.length > 0 ||
      (desktopLaunch.extraDroppedFiles ?? 0) > 0
    );
  });
  const [autoDetectEnabled, setAutoDetectEnabled] = useState(true);
  const [customDelimiter, setCustomDelimiter] = useState<string>("");
  const [isDraggingGlobal, setIsDraggingGlobal] = useState(false);
  const dragCounter = useRef(0);
  const parseGenerationRef = useRef(0);
  const delimiterDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (delimiterDebounceRef.current) clearTimeout(delimiterDebounceRef.current);
    };
  }, []);

  const handleGlobalDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current++;
    if (dragCounter.current === 1) setIsDraggingGlobal(true);
  }, []);

  const handleGlobalDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const next = e.relatedTarget as Node | null;
    if (next && e.currentTarget.contains(next)) return;
    dragCounter.current--;
    if (dragCounter.current <= 0) {
      dragCounter.current = 0;
      setIsDraggingGlobal(false);
    }
  }, []);

  const handleGlobalDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const doParse = useCallback(async (f: File, delimiter?: string, preserveView = false) => {
    const gen = ++parseGenerationRef.current;
    let showedParsing = false;
    if (!preserveView) {
      setData(null);
      setParsing(true);
      showedParsing = true;
    }
    setError(null);
    try {
      const result = await parseCSV(f, delimiter || undefined);
      if (gen !== parseGenerationRef.current) return;
      setData(result);
    } catch {
      if (gen !== parseGenerationRef.current) return;
      setError("Failed to parse file. Please check the format and try again.");
    } finally {
      if (showedParsing && gen === parseGenerationRef.current) {
        setParsing(false);
      }
    }
  }, []);

  const handleFile = useCallback(
    async (f: File) => {
      if (delimiterDebounceRef.current) {
        clearTimeout(delimiterDebounceRef.current);
        delimiterDebounceRef.current = null;
      }
      setLaunchBannerOpen(false);
      setFile(f);
      setAutoDetectEnabled(true);
      setCustomDelimiter("");
      await doParse(f);
    },
    [doParse]
  );

  const resetDragUi = useCallback(() => {
    dragCounter.current = 0;
    setIsDraggingGlobal(false);
  }, []);

  const handleGlobalDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      resetDragUi();
      const f = e.dataTransfer.files[0];
      if (f) handleFile(f);
    },
    [handleFile, resetDragUi]
  );

  const handleAutoDetectChange = useCallback(
    (enabled: boolean) => {
      if (!file) return;
      if (delimiterDebounceRef.current) {
        clearTimeout(delimiterDebounceRef.current);
        delimiterDebounceRef.current = null;
      }
      setAutoDetectEnabled(enabled);
      if (enabled) {
        setCustomDelimiter("");
        void doParse(file, undefined, true);
      } else {
        const seed = data?.delimiter ?? "";
        setCustomDelimiter(seed);
      }
    },
    [file, doParse, data]
  );

  const handleManualDelimiterChange = useCallback(
    (delimiter: string) => {
      setCustomDelimiter(delimiter);
      if (!file || autoDetectEnabled) return;

      if (delimiterDebounceRef.current) {
        clearTimeout(delimiterDebounceRef.current);
        delimiterDebounceRef.current = null;
      }

      if (delimiter === "") {
        return;
      }

      if (data && delimiter === data.delimiter) {
        return;
      }

      delimiterDebounceRef.current = setTimeout(() => {
        void doParse(file, delimiter, true);
      }, 300);
    },
    [file, doParse, data, autoDetectEnabled]
  );

  const handleDownload = useCallback(async () => {
    if (!data) return;
    setGenerating(true);
    setProgress(0);
    try {
      const stem = file?.name?.replace(/\.[^/.]+$/, "") || "export";
      await downloadExcelInBrowser(data, setProgress, `${stem}.xlsx`);
    } catch (err) {
      const msg =
        typeof err === "string"
          ? err
          : err instanceof Error
            ? err.message
            : "Failed to generate Excel file.";
      if (/save cancelled|Save cancelled/i.test(msg)) return;
      setError(msg);
    } finally {
      setGenerating(false);
    }
  }, [data, file?.name]);

  /* ── Empty state: full-page dropzone ── */
  if (!data) {
    return (
      <div
        className="flex h-screen flex-col"
        onDragEnter={handleGlobalDragEnter}
        onDragLeave={handleGlobalDragLeave}
        onDragOver={handleGlobalDragOver}
        onDrop={handleGlobalDrop}
      >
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
              Csv to Excel
            </h1>
          </div>
          {(showDesktopDownload || !isTauri) && (
            <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
              {showDesktopDownload && (
                <Button variant="outline" size="sm" className="h-8 gap-1.5" asChild>
                  <a
                    href={desktopDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MonitorDown className="h-3.5 w-3.5" />
                    Desktop app
                  </a>
                </Button>
              )}
              {!isTauri && (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  Data never leaves your browser
                </p>
              )}
            </div>
          )}
        </motion.header>

        {/* Full-page dropzone */}
        <motion.div
          initial="hidden"
          animate="visible"
          variants={reveal}
          className="flex-1"
        >
          <Dropzone
            onFile={handleFile}
            currentFile={file}
            fullPage
            onDragSessionEnd={resetDragUi}
          />
        </motion.div>

        {error && (
          <p className="px-6 py-3 text-center text-sm text-destructive whitespace-pre-wrap">
            {error}
          </p>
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
                {file?.name || "Csv to Excel"}
              </h1>
              {!isTauri && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3 shrink-0" />
                  Client-side only
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-end">
            {showDesktopDownload && (
              <Button variant="outline" size="sm" className="h-8 gap-1.5 shrink-0" asChild>
                <a
                  href={desktopDownloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MonitorDown className="h-3.5 w-3.5" />
                  Desktop app
                </a>
              </Button>
            )}
            {/* Replace file */}
            <Dropzone
              onFile={handleFile}
              currentFile={file}
              compact
              onDragSessionEnd={resetDragUi}
            />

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
          className="flex flex-nowrap items-center justify-between gap-x-6 overflow-x-auto px-6 py-2 bg-secondary/30"
        >
          <FileStats rowCount={data!.rowCount} columnCount={data!.headers.length} />
          <DelimiterOverride
            autoDetectEnabled={autoDetectEnabled}
            detectedDelimiter={data!.delimiter}
            customDelimiter={customDelimiter}
            onAutoDetectChange={handleAutoDetectChange}
            onManualDelimiterChange={handleManualDelimiterChange}
          />
        </motion.div>
      </motion.div>

      {launchBannerOpen && desktopLaunch?.status === "ok" && (
        <motion.div
          initial="hidden"
          animate="visible"
          variants={reveal}
          className="shrink-0 px-6 pt-3"
        >
          <Alert className="relative border-primary/30 bg-primary/5 pr-12">
            <CheckCircle2 className="h-4 w-4 text-primary" />
            <AlertTitle>
              {desktopLaunch.savedPaths.length > 0 ? "Excel saved" : "Opened from shortcut"}
            </AlertTitle>
            <AlertDescription>
              {desktopLaunch.savedPaths.length > 0 ? (
                <>
                  <p className="mb-2 text-foreground/90">
                    Your CSV was converted and saved next to the original file:
                  </p>
                  <ul className="list-none space-y-1 font-mono text-xs break-all text-foreground/80">
                    {desktopLaunch.savedPaths.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </>
              ) : (
                <>
                  {(desktopLaunch.extraDroppedFiles ?? 0) > 0 && (
                    <p className="mb-2 text-foreground/90">
                      Multiple files were provided; showing the first one that loaded successfully.{" "}
                      {desktopLaunch.extraDroppedFiles} other file
                      {desktopLaunch.extraDroppedFiles === 1 ? "" : "s"} were not opened in the
                      converter.
                    </p>
                  )}
                </>
              )}
              {desktopLaunch.failureMessages.length > 0 && (
                <p className="mt-3 text-sm text-destructive whitespace-pre-wrap">
                  {desktopLaunch.savedPaths.length > 0
                    ? "Some files could not be converted:"
                    : "Details:"}
                  {"\n"}
                  {desktopLaunch.failureMessages.join("\n")}
                </p>
              )}
            </AlertDescription>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-2 top-2 h-8 w-8 text-muted-foreground hover:text-foreground"
              onClick={() => setLaunchBannerOpen(false)}
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </Button>
          </Alert>
        </motion.div>
      )}

      {error && (
        <p className="px-6 py-2 text-center text-sm text-destructive whitespace-pre-wrap">
          {error}
        </p>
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
