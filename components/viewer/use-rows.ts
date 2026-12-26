import { useEffect, useState } from "react";
import type { RowsQuery, RowsResult } from "@/lib/api";
import { callDb, type RequestError } from "@/lib/db-client";
import { getDemoRows } from "@/lib/demo-data";

type Loaded = { key: string; page: number; result?: RowsResult; error?: RequestError };

async function loadRows(token: string | null, query: RowsQuery, signal: AbortSignal) {
  if (token === null) return getDemoRows(query);
  return callDb(token, { op: "rows", ...query }, signal);
}

/** Loads one page of a table. While the next answer loads, the last one stays available. */
export function useRows(token: string | null, query: RowsQuery, attempt: number) {
  const { table, page, search, sort } = query;
  const key = JSON.stringify([table, page, search, sort, attempt]);
  const [loaded, setLoaded] = useState<Loaded>();

  useEffect(() => {
    const controller = new AbortController();
    // An answer that arrives after the user has moved on is dropped.
    const show = (next: Loaded) => {
      if (!controller.signal.aborted) setLoaded(next);
    };
    loadRows(token, { table, page, search, sort }, controller.signal).then(
      (result) => show({ key, page, result }),
      (error: RequestError) => show({ key, page, error }),
    );
    return () => controller.abort();
  }, [token, table, page, search, sort, key]);

  return { ...loaded, loading: loaded?.key !== key };
}
