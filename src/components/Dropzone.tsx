import { useCallback, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Upload, FileSpreadsheet } from "lucide-react";

interface DropzoneProps {
  onFile: (file: File) => void;
  currentFile: File | null;
}

export default function Dropzone({ onFile, currentFile }: DropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) onFile(file);
    },
    [onFile]
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) onFile(file);
    },
    [onFile]
  );

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <motion.div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      animate={{
        scale: isDragging ? 1.02 : 1,
        borderColor: isDragging
          ? "hsl(222.2, 47.4%, 11.2%)"
          : "hsl(214.3, 31.8%, 91.4%)",
      }}
      transition={{ duration: 0.2 }}
      className="relative flex cursor-pointer flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed bg-muted/30 px-8 py-16 text-center transition-colors hover:bg-muted/50"
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.txt"
        className="hidden"
        onChange={handleChange}
      />

      {currentFile ? (
        <>
          <FileSpreadsheet className="h-12 w-12 text-primary" />
          <div>
            <p className="text-sm font-medium text-foreground">
              {currentFile.name}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatSize(currentFile.size)} — Drop another file to replace
            </p>
          </div>
        </>
      ) : (
        <>
          <Upload className="h-12 w-12 text-muted-foreground/60" />
          <div>
            <p className="text-sm font-medium text-foreground">
              Drop your CSV or TXT file here
            </p>
            <p className="text-xs text-muted-foreground">
              or click to browse — supports comma, semicolon, pipe, and tab
              delimiters
            </p>
          </div>
        </>
      )}
    </motion.div>
  );
}
