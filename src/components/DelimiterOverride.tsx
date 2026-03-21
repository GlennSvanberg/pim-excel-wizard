import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground whitespace-nowrap">
        {isOverridden ? "Override:" : "Override delimiter:"}
      </span>
      {COMMON_DELIMITERS.map((d) => (
        <Button
          key={d.value}
          variant={customDelimiter === d.value ? "default" : "ghost"}
          size="sm"
          className="h-6 px-2 text-xs"
          onClick={() => handleApply(d.value)}
        >
          {d.label}
        </Button>
      ))}
      <Input
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        placeholder="Other…"
        className="h-6 w-16 text-xs px-2 bg-secondary/50"
      />
      <Button
        variant="ghost"
        size="sm"
        className="h-6 px-2 text-xs"
        disabled={!inputValue || inputValue === customDelimiter}
        onClick={() => handleApply(inputValue)}
      >
        Apply
      </Button>
      {isOverridden && (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleReset}
          className="h-6 px-1.5 text-xs gap-1 text-muted-foreground"
        >
          <RotateCcw className="h-3 w-3" />
        </Button>
      )}
    </div>
  );
}
