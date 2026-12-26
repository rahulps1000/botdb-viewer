import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { type Row, SQL_ROW_LIMIT } from "@/lib/api";
import { callDb, type RequestError } from "@/lib/db-client";
import { DataGrid } from "./data-grid";
import { EmptyState, ErrorState, LoadingRows } from "./states";

type Outcome = { id: number; rows?: Row[]; error?: RequestError };
type Props = { token: string | null; onDisconnect: () => void };

export function SqlPanel({ token, onDisconnect }: Props) {
  const [sql, setSql] = useState("");
  const [outcome, setOutcome] = useState<Outcome>();
  const [running, setRunning] = useState(false);
  const request = useRef<AbortController>(null);
  useEffect(() => () => request.current?.abort(), []);

  if (token === null) {
    return (
      <EmptyState
        title="SQL needs a real bot"
        action={
          <Button variant="outline" onClick={onDisconnect}>
            Connect a bot
          </Button>
        }
      >
        The demo has sample rows but no database to run queries on.
      </EmptyState>
    );
  }

  async function run(event?: FormEvent) {
    event?.preventDefault();
    if (token === null || running || !sql.trim()) return;
    request.current = new AbortController();
    const { signal } = request.current;
    const id = (outcome?.id ?? 0) + 1;
    setRunning(true);
    const next = await callDb(token, { op: "sql", sql }, signal).then(
      ({ rows }): Outcome => ({ id, rows }),
      (error: RequestError): Outcome => ({ id, error }),
    );
    if (signal.aborted) return;
    setOutcome(next);
    setRunning(false);
  }

  const { rows, error } = outcome ?? {};
  function status() {
    if (running) return "Running…";
    if (!rows) return "";
    if (rows.length === SQL_ROW_LIMIT) return `First ${SQL_ROW_LIMIT} rows. There may be more.`;
    return rows.length === 1 ? "1 row" : `${rows.length} rows`;
  }

  return (
    <>
      <form onSubmit={run} className="grid gap-2 border-b px-4 py-3">
        <Label htmlFor="sql">Read-only SQL query</Label>
        <Textarea
          id="sql"
          rows={3}
          maxLength={10_000}
          spellCheck={false}
          autoCapitalize="none"
          placeholder="SELECT * FROM users LIMIT 20"
          aria-describedby="sql-help"
          value={sql}
          onChange={(event) => setSql(event.target.value)}
          className="max-h-40 font-mono"
        />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button type="submit" disabled={running || !sql.trim()}>
            Run query
          </Button>
          <p id="sql-help" className="text-muted-foreground">
            SELECT, WITH and VALUES only. Shows up to {SQL_ROW_LIMIT} rows.
          </p>
        </div>
      </form>

      {running && <LoadingRows />}
      {!running && error && (
        <ErrorState error={error} title="Couldn't run this query" onRetry={() => run()} onDisconnect={onDisconnect} />
      )}
      {!running && rows?.length === 0 && (
        <EmptyState title="No rows returned">The query ran, but nothing matched it.</EmptyState>
      )}
      {!running && rows && rows.length > 0 && (
        <DataGrid
          key={outcome?.id}
          label="Query results"
          columns={Object.keys(rows[0]).map((name) => ({ name }))}
          rows={rows}
        />
      )}
      {!outcome && !running && <div className="flex-1" />}
      <p role="status" className="flex min-h-11 items-center border-t px-4 text-muted-foreground tabular-nums">
        {status()}
      </p>
    </>
  );
}
