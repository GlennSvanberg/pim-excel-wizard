import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface PreviewTableProps {
  headers: string[];
  rows: string[][];
}

export default function PreviewTable({ headers, rows }: PreviewTableProps) {
  const preview = rows.slice(0, 100);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-6 py-2">
        <p className="text-xs text-muted-foreground">
          Showing first {preview.length} of {rows.length.toLocaleString()} rows
        </p>
      </div>
      <div className="flex-1 overflow-auto px-6 pb-4">
        <div className="rounded-lg border border-border/50 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-[hsl(220,50%,15%)] hover:bg-[hsl(220,50%,15%)] border-b border-border/30">
                {headers.map((h, i) => (
                  <TableHead
                    key={i}
                    className="whitespace-nowrap text-xs font-semibold text-blue-300 tracking-wide uppercase"
                  >
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {preview.map((row, ri) => (
                <TableRow
                  key={ri}
                  className="border-b border-border/30 hover:bg-secondary/40 transition-colors"
                >
                  {row.map((cell, ci) => (
                    <TableCell
                      key={ci}
                      className="whitespace-nowrap text-sm py-2.5"
                    >
                      {cell}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
