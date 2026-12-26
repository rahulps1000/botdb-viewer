import { type ColumnDef, tableFeatures, useTable } from "@tanstack/react-table";
import { ArrowDownIcon, ArrowUpIcon, KeyRoundIcon } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Column, Row, Sort } from "@/lib/api";
import { cn } from "@/lib/utils";
import { CellValue } from "./cell-value";
import { RowDetails } from "./row-details";

// The first column stays in place while the others scroll sideways.
const PINNED = "sticky left-0 z-10 border-r max-w-40 sm:max-w-xs";

const features = tableFeatures({});

function toColumnDef({ name, type, primaryKey }: Column): ColumnDef<typeof features, Row> {
  return {
    id: name,
    // Not accessorKey, which reads a name like "a.b" as a nested field.
    accessorFn: (row) => row[name],
    header: () => (
      <>
        {primaryKey && (
          <KeyRoundIcon role="img" aria-label="Primary key" className="size-3.5 text-highlight" />
        )}
        {name}
        {type && <span className="text-xs font-normal text-muted-foreground">{type.toLowerCase()}</span>}
      </>
    ),
    cell: ({ row }) => <CellValue value={row.original[name]} />,
  };
}

type Props = {
  /** What the rows are, for screen readers and the row details. */
  label: string;
  columns: Column[];
  /** Left out of the grid, but still shown in the row details. */
  hiddenColumns?: string[];
  rows: Row[];
  busy?: boolean;
  sort?: Sort;
  /** Without this, the column headers are plain text. */
  onSort?: (column: string) => void;
};

export function DataGrid({ label, columns, hiddenColumns, rows, busy, sort, onSort }: Props) {
  const [openRow, setOpenRow] = useState<Row>();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const openRowButton = useRef<HTMLButtonElement>(null);
  const columnDefs = useMemo(
    () => columns.filter(({ name }) => !hiddenColumns?.includes(name)).map(toColumnDef),
    [columns, hiddenColumns],
  );
  const table = useTable({ features, columns: columnDefs, data: rows });

  function open(row: Row, element: HTMLElement) {
    openRowButton.current = element.querySelector("button");
    setOpenRow(row);
    setDetailsOpen(true);
  }

  return (
    <>
      <Table
        aria-busy={busy}
        // Separate borders, because collapsed ones don't move with sticky cells.
        className={cn("border-separate border-spacing-0 transition-opacity", busy && "opacity-60")}
        containerProps={{
          role: "region",
          "aria-label": label,
          tabIndex: 0,
          className:
            "min-h-0 flex-1 overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        }}
      >
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header, index) => {
                const sorted = sort?.column === header.column.id ? sort.direction : undefined;
                const SortIcon = sorted === "desc" ? ArrowDownIcon : ArrowUpIcon;
                return (
                  <TableHead
                    key={header.id}
                    scope="col"
                    aria-sort={sorted && (sorted === "asc" ? "ascending" : "descending")}
                    className={cn("sticky top-0 z-10 border-b bg-muted px-3", index === 0 && `${PINNED} z-20`)}
                  >
                    {onSort ? (
                      <button
                        type="button"
                        onClick={() => onSort(header.column.id)}
                        className="group/sort flex h-9 w-full cursor-pointer items-center gap-1.5 rounded outline-none focus-visible:ring-2 focus-visible:ring-ring max-md:h-11"
                      >
                        <table.FlexRender header={header} />
                        <SortIcon
                          aria-hidden
                          className={cn(
                            "size-3.5",
                            sorted ? "text-highlight" : "opacity-0 group-hover/sort:opacity-60",
                          )}
                        />
                      </button>
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <table.FlexRender header={header} />
                      </span>
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow
              key={row.id}
              className="group/row cursor-pointer"
              onClick={(event) => open(row.original, event.currentTarget)}
            >
              {row.getAllCells().map((cell, index) => (
                <TableCell
                  key={cell.id}
                  className={cn(
                    "h-9 max-w-xs truncate border-b px-3 py-0 tabular-nums group-hover/row:bg-accent max-md:h-11",
                    index === 0 && `${PINNED} bg-background`,
                  )}
                >
                  {index === 0 ? (
                    // The keyboard and screen reader way to open a row. Clicking anywhere works too.
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      className="flex h-full w-full cursor-pointer items-center rounded outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="sr-only">Open row: </span>
                      <span className="truncate">
                        <table.FlexRender cell={cell} />
                      </span>
                    </button>
                  ) : (
                    <table.FlexRender cell={cell} />
                  )}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <RowDetails
        description={label}
        columns={columns}
        row={openRow}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        onClosed={() => openRowButton.current?.focus()}
      />
    </>
  );
}
