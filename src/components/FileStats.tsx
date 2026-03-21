interface FileStatsProps {
  rowCount: number;
  columnCount: number;
}

export default function FileStats({ rowCount, columnCount }: FileStatsProps) {
  return (
    <p className="text-xs text-muted-foreground tabular-nums">
      <span className="text-foreground font-medium">{rowCount.toLocaleString()}</span>
      {" rows · "}
      <span className="text-foreground font-medium">{columnCount.toLocaleString()}</span>
      {" columns"}
    </p>
  );
}
