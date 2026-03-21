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
  const preview = rows.slice(0, 10);

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        Showing first {preview.length} of {rows.length.toLocaleString()} rows
      </p>
      <div className="overflow-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow className="bg-primary hover:bg-primary">
              {headers.map((h, i) => (
                <TableHead
                  key={i}
                  className="whitespace-nowrap font-semibold text-primary-foreground"
                >
                  {h}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {preview.map((row, ri) => (
              <TableRow key={ri}>
                {row.map((cell, ci) => (
                  <TableCell key={ci} className="whitespace-nowrap">
                    {cell}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
