import { useCallback, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Upload, FileSpreadsheet, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DropzoneProps {
  onFile: (file: File) => void;
  currentFile: File | null;
  fullPage?: boolean;
  compact?: boolean;
  /** Reset parent drag counters / overlay (e.g. nested dragenter/dragleave bugs in WebView2). */
  onDragSessionEnd?: () => void;
}

export default function Dropzone({
  onFile,
  currentFile,
  fullPage,
  compact,
  onDragSessionEnd,
}: DropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      onDragSessionEnd?.();
      const file = e.dataTransfer.files[0];
      if (file) onFile(file);
    },
    [onFile, onDragSessionEnd]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = e.relatedTarget as Node | null;
    if (next && e.currentTarget.contains(next)) return;
    setIsDragging(false);
  }, []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        onFile(file);
        // Reset so re-uploading same file works
        e.target.value = "";
      }
    },
    [onFile]
  );

  const handleClick = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept=".csv,.txt"
      className="hidden"
      onChange={handleChange}
    />
  );

  /* ── Compact: just a replace button ── */
  if (compact) {
    return (
      <div className="inline-flex">
        {fileInput}
        <Button
          variant="outline"
          size="sm"
          onClick={handleClick}
          className="gap-1.5 text-xs"
        >
          <RefreshCw className="h-3 w-3" />
          Replace file
        </Button>
      </div>
    );
  }

  /* ── Full-page dropzone ── */
  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleClick}
      className={`relative flex cursor-pointer flex-col items-center justify-center gap-5 text-center transition-colors
        ${fullPage ? "h-full" : "rounded-xl border-2 border-dashed px-8 py-16"}
        ${isDragging ? "bg-primary/5 ring-2 ring-primary/30 ring-inset" : "hover:bg-secondary/30"}
      `}
    >
      {fileInput}

      {/* Animated icon — pointer-events-none avoids spurious dragleave when hovering children (WebView). */}
      <motion.div
        animate={{
          scale: isDragging ? 1.1 : 1,
        }}
        transition={{ duration: 0.25 }}
        className="pointer-events-none flex h-20 w-20 items-center justify-center rounded-2xl bg-secondary/60 border border-border/50"
      >
        {currentFile ? (
          <FileSpreadsheet className="h-9 w-9 text-primary" />
        ) : (
          <Upload className="h-9 w-9 text-muted-foreground/50" />
        )}
      </motion.div>

      {currentFile ? (
        <div className="pointer-events-none">
          <p className="text-sm font-medium text-foreground">{currentFile.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatSize(currentFile.size)} — Drop another file to replace
          </p>
        </div>
      ) : (
        <div className="pointer-events-none">
          <p className="text-base font-medium text-foreground">Drop your file here</p>
          <p className="mt-1 text-sm text-muted-foreground">or click to browse</p>
        </div>
      )}
    </div>
  );
}
