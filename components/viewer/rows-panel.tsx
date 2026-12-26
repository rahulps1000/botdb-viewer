import {
  ChevronLeftIcon,
  ChevronRightIcon,
  Columns3Icon,
  DownloadIcon,
  RefreshCwIcon,
  SearchIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { PAGE_SIZE, type Sort } from "@/lib/api";
import { downloadCsv, toCsv } from "@/lib/csv";
import { DataGrid } from "./data-grid";
import { EmptyState, ErrorState, LoadingRows } from "./states";
import { useRows } from "./use-rows";

const SEARCH_DELAY_MS = 400;

type Props = {
  token: string | null;
  table: string;
  onRefreshTables: () => void;
  onDisconnect: () => void;
};

/** One table's rows. Give it the table as its key, so search, sorting and columns start fresh. */
export function RowsPanel({ token, table, onRefreshTables, onDisconnect }: Props) {
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>();
  const [page, setPage] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [hiddenColumns, setHiddenColumns] = useState<string[]>([]);

  // Waits for a pause in typing, because every search is a request to the bot's database.
  useEffect(() => {
    if (searchText.trim() === search) return;
    const timer = setTimeout(() => {
      setSearch(searchText.trim());
      setPage(0);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText, search]);

  const { result, error, loading, page: loadedPage = 0 } = useRows(token, { table, page, search, sort }, attempt);
  const columns = result?.columns ?? [];
  const visibleColumns = columns.filter(({ name }) => !hiddenColumns.includes(name));

  function refresh() {
    setAttempt(attempt + 1);
    onRefreshTables();
  }

  // Each press moves on: ascending, descending, then the table's own order.
  function toggleSort(column: string) {
    if (sort?.column !== column) setSort({ column, direction: "asc" });
    else setSort(sort.direction === "asc" ? { column, direction: "desc" } : undefined);
    setPage(0);
  }

  function toggleColumn(name: string) {
    setHiddenColumns(
      hiddenColumns.includes(name) ? hiddenColumns.filter((hidden) => hidden !== name) : [...hiddenColumns, name],
    );
  }

  function exportCsv() {
    if (!result) return;
    downloadCsv(table, toCsv(visibleColumns.map(({ name }) => name), result.rows));
    toast.success(`Exported ${result.rows.length} rows from this page`);
  }

  function status() {
    if (loading) return "Loading…";
    if (!result) return "";
    if (result.rows.length === 0) return "0 rows";
    const first = loadedPage * PAGE_SIZE + 1;
    const range = `${first} to ${first + result.rows.length - 1}`;
    return result.total === null ? range : `${range} of ${result.total}`;
  }

  return (
    <>
      <div className="flex items-center gap-1 border-b px-4 py-1.5">
        <div className="relative mr-auto min-w-0 flex-1 md:max-w-xs">
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label={`Search ${table}`}
            placeholder="Search"
            maxLength={200}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            className="pl-8"
          />
        </div>
        <Button variant="ghost" aria-label="Refresh" className="max-md:w-11" onClick={refresh}>
          <RefreshCwIcon /> <span className="max-md:hidden">Refresh</span>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" aria-label="Columns" className="max-md:w-11" disabled={columns.length === 0}>
              <Columns3Icon /> <span className="max-md:hidden">Columns</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto max-w-72">
            {columns.map(({ name }) => {
              const checked = !hiddenColumns.includes(name);
              return (
                <DropdownMenuCheckboxItem
                  key={name}
                  checked={checked}
                  // One column has to stay, or there would be no rows to see or open.
                  disabled={checked && visibleColumns.length === 1}
                  onCheckedChange={() => toggleColumn(name)}
                  // Keeps the menu open, so several columns can be changed at once.
                  onSelect={(event) => event.preventDefault()}
                >
                  <span className="truncate">{name}</span>
                </DropdownMenuCheckboxItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          variant="ghost"
          aria-label="Export CSV"
          className="max-md:w-11"
          disabled={loading || !result?.rows.length}
          onClick={exportCsv}
        >
          <DownloadIcon /> <span className="max-md:hidden">Export CSV</span>
        </Button>
      </div>

      {loading && !result?.rows.length && <LoadingRows />}
      {!loading && error && (
        <ErrorState error={error} title="Couldn't load these rows" onRetry={refresh} onDisconnect={onDisconnect} />
      )}
      {!loading &&
        result?.rows.length === 0 &&
        (loadedPage > 0 ? (
          <EmptyState title="No rows on this page">Some rows were removed. Go back to the previous page.</EmptyState>
        ) : search ? (
          <EmptyState
            title="No rows match your search"
            action={
              <Button variant="outline" onClick={() => setSearchText("")}>
                Clear search
              </Button>
            }
          >
            Nothing in {table} contains “{search}”. Check the spelling or try fewer letters.
          </EmptyState>
        ) : (
          <EmptyState title="This table is empty">
            Rows appear here once your bot adds them. Choose Refresh to check again.
          </EmptyState>
        ))}
      {result && result.rows.length > 0 && (
        <DataGrid
          // A new page starts scrolled to the top left. Sorting keeps the grid, so the header keeps focus.
          key={loadedPage}
          label={`Rows in ${table}`}
          columns={columns}
          hiddenColumns={hiddenColumns}
          rows={result.rows}
          busy={loading}
          sort={sort}
          onSort={toggleSort}
        />
      )}

      <nav aria-label="Pages" className="flex min-h-14 items-center gap-2 border-t px-4 py-1.5 text-sm">
        <p role="status" className="mr-auto text-muted-foreground tabular-nums">
          {status()}
          {!loading && sort && (
            <span className="sr-only">
              , sorted by {sort.column}, {sort.direction === "asc" ? "ascending" : "descending"}
            </span>
          )}
        </p>
        <Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>
          <ChevronLeftIcon /> Previous
        </Button>
        <Button variant="outline" disabled={!result?.hasMore} onClick={() => !loading && setPage(page + 1)}>
          Next <ChevronRightIcon />
        </Button>
      </nav>
    </>
  );
}
