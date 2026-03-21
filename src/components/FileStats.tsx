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
    { icon: Columns3, label: "Cols", value: columnCount.toLocaleString() },
    { icon: SeparatorHorizontal, label: "Delim", value: getDelimiterLabel(delimiter) },
  ];

  return (
    <div className="flex items-center gap-4">
      {stats.map((s) => (
        <div key={s.label} className="flex items-center gap-2">
          <s.icon className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">{s.label}</span>
          <span className="text-xs font-semibold tabular-nums text-foreground">
            {s.value}
          </span>
        </div>
      ))}
    </div>
  );
}
