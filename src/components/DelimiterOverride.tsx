import { useRef } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

interface DelimiterOverrideProps {
  autoDetectEnabled: boolean;
  detectedDelimiter: string;
  customDelimiter: string;
  onAutoDetectChange: (enabled: boolean) => void;
  onManualDelimiterChange: (delimiter: string) => void;
}

function toInputDisplay(d: string): string {
  if (d === "\t") return "\\t";
  return d;
}

function fromInputDisplay(s: string): string {
  if (s === "\\t") return "\t";
  return s;
}

export default function DelimiterOverride({
  autoDetectEnabled,
  detectedDelimiter,
  customDelimiter,
  onManualDelimiterChange,
  onAutoDetectChange,
}: DelimiterOverrideProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const inputValue = autoDetectEnabled
    ? toInputDisplay(detectedDelimiter)
    : toInputDisplay(customDelimiter);

  const focusAndSelectInput = () => {
    const el = inputRef.current;
    if (!el) return;
    el.focus();
    el.select();
  };

  return (
    <div className="flex items-center gap-3 flex-nowrap shrink-0">
      <div className="flex items-center gap-2 shrink-0">
        <Switch
          id="csv-delim-auto"
          className="scale-90"
          checked={autoDetectEnabled}
          onCheckedChange={(on) => {
            onAutoDetectChange(on);
            if (!on) {
              requestAnimationFrame(() => {
                requestAnimationFrame(focusAndSelectInput);
              });
            }
          }}
        />
        <Label htmlFor="csv-delim-auto" className="text-xs font-normal text-muted-foreground cursor-pointer">
          Auto-detect
        </Label>
      </div>
      <div className="flex items-center gap-2 w-[11rem] shrink-0">
        <span className="text-xs text-muted-foreground shrink-0">Delimiter</span>
        <Input
          ref={inputRef}
          value={inputValue}
          onChange={(e) => {
            if (autoDetectEnabled) return;
            onManualDelimiterChange(fromInputDisplay(e.target.value));
          }}
          disabled={autoDetectEnabled}
          className="h-8 min-w-0 flex-1 font-mono text-xs bg-secondary/50 border-0 shadow-none focus-visible:ring-1 disabled:opacity-60"
          placeholder="e.g. , ; |"
          title="Use \\t for tab"
          spellCheck={false}
          autoComplete="off"
          aria-label="Custom CSV delimiter"
        />
      </div>
    </div>
  );
}
