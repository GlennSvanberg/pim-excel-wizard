import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { getDelimiterLabel } from "@/lib/csv-parser";
import { RotateCcw } from "lucide-react";

interface DelimiterOverrideProps {
  detectedDelimiter: string;
  customDelimiter: string;
  onDelimiterChange: (delimiter: string) => void;
}

const COMMON_DELIMITERS = [
  { label: "§", value: "§" },
  { label: "|", value: "|" },
  { label: ";", value: ";" },
  { label: "Tab", value: "\t" },
];

export default function DelimiterOverride({
  detectedDelimiter,
  customDelimiter,
  onDelimiterChange,
}: DelimiterOverrideProps) {
  const [inputValue, setInputValue] = useState(customDelimiter);
  const isOverridden = customDelimiter !== "";

  const handleApply = (value: string) => {
    if (value && value !== detectedDelimiter) {
      setInputValue(value);
      onDelimiterChange(value);
    }
  };

  const handleReset = () => {
    setInputValue("");
    onDelimiterChange("");
  };

  return (
    <div className="rounded-lg border bg-card px-4 py-3 space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-xs text-muted-foreground">
          {isOverridden
            ? `Delimiter overridden to: ${getDelimiterLabel(customDelimiter)}`
            : "Wrong delimiter? Override it:"}
        </Label>
        {isOverridden && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="h-6 px-2 text-xs gap-1"
          >
            <RotateCcw className="h-3 w-3" />
            Auto-detect
          </Button>
        )}
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        {COMMON_DELIMITERS.map((d) => (
          <Button
            key={d.value}
            variant={customDelimiter === d.value ? "default" : "outline"}
            size="sm"
            className="h-7 px-3 text-xs"
            onClick={() => handleApply(d.value)}
          >
            {d.label}
          </Button>
        ))}
        <div className="flex items-center gap-1.5">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Custom…"
            className="h-7 w-24 text-xs"
          />
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-3 text-xs"
            disabled={!inputValue || inputValue === customDelimiter}
            onClick={() => handleApply(inputValue)}
          >
            Apply
          </Button>
        </div>
      </div>
    </div>
  );
}
