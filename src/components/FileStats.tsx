import { Rows3, Columns3, SeparatorHorizontal } from "lucide-react";
import { getDelimiterLabel } from "@/lib/csv-parser";

interface FileStatsProps {
  rowCount: number;
  columnCount: number;
  delimiter: string;
}

export default function FileStats({ rowCount, columnCount, delimiter }: FileStatsProps) {
  const stats = [
    { icon: Rows3, label: "Rows", value: rowCount.toLocaleString() },
    { icon: Columns3, label: "Columns", value: columnCount.toLocaleString() },
    { icon: SeparatorHorizontal, label: "Delimiter", value: getDelimiterLabel(delimiter) },
  ];

  return (
    <div className="grid grid-cols-3 gap-3">
      {stats.map((s) => (
        <div
          key={s.label}
          className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3"
        >
          <s.icon className="h-4 w-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="truncate text-sm font-semibold tabular-nums text-foreground">
              {s.value}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
