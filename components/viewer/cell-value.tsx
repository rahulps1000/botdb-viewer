import type { Cell } from "@/lib/api";

/** A database value as plain text. NULL is styled so it can't be mistaken for the word. */
export function CellValue({ value }: { value: Cell }) {
  if (value === null) return <span className="text-muted-foreground italic">NULL</span>;
  if (value === "") return <span className="text-muted-foreground italic">empty text</span>;
  return String(value);
}
