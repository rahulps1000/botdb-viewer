import {
  PAGE_SIZE,
  type Column,
  type Row,
  type RowsRequest,
  type RowsResult,
  type SqlResult,
  type TablesResult,
} from "@/lib/api";
import { getSchemaSource, runQueries, type Query, type QueryResult } from "./client";
import { DbError } from "./errors";
import { likePattern, quoteIdentifier, tablesFromSchema, wrapSelect } from "./sql";

export { DbError };

const TIMEOUT_MS = 25_000;
const COUNT_TIMEOUT_MS = 8_000;

function rowsOrThrow(result: QueryResult): Row[] {
  if ("error" in result) {
    throw new DbError("query_failed", `The database reported an error: ${result.error}`);
  }
  return result.rows;
}

export async function listTables(token: string): Promise<TablesResult> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const sql =
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY name";
  const [result] = await runQueries(token, [{ sql }], signal);
  if ("rows" in result) {
    return { tables: result.rows.map((row) => String(row.name)), source: "database" };
  }
  const source = await getSchemaSource(token, signal);
  return { tables: source ? tablesFromSchema(source) : [], source: "schema" };
}

function toColumns(info: QueryResult, sample: Row[]): Column[] {
  if ("rows" in info && info.rows.length > 0) {
    return info.rows.map((row) => ({
      name: String(row.name),
      type: String(row.type ?? ""),
      primaryKey: Number(row.pk) > 0,
    }));
  }
  return Object.keys(sample[0] ?? {}).map((name) => ({ name }));
}

export async function getRows(token: string, request: RowsRequest): Promise<RowsResult> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const table = quoteIdentifier(request.table);
  const columnsQuery: Query = {
    sql: "SELECT name, type, pk FROM pragma_table_info(:table)",
    params: { ":table": request.table },
  };

  let columns: Column[] | undefined;
  let where = "";
  let order = "";
  const searchParams: Record<string, string> = {};

  // Searching and sorting may only name real columns, so those are looked up first.
  if (request.search || request.sort) {
    const sampleQuery = { sql: `SELECT * FROM ${table} LIMIT 1` };
    const [info, sample] = await runQueries(token, [columnsQuery, sampleQuery], signal);
    columns = toColumns(info, rowsOrThrow(sample));
    const { search, sort } = request;
    if (sort && columns.length > 0) {
      if (!columns.some((column) => column.name === sort.column)) {
        throw new DbError("bad_request", "That column doesn't exist in this table.");
      }
      order = ` ORDER BY ${quoteIdentifier(sort.column)} ${sort.direction === "desc" ? "DESC" : "ASC"}`;
    }
    if (search && columns.length > 0) {
      const matches = columns.map(
        ({ name }) => `CAST(${quoteIdentifier(name)} AS TEXT) LIKE :search ESCAPE '\\'`,
      );
      where = ` WHERE ${matches.join(" OR ")}`;
      searchParams[":search"] = likePattern(search);
    }
  }

  const rowsQuery: Query = {
    sql: `SELECT * FROM ${table}${where}${order} LIMIT :limit OFFSET :offset`,
    params: { ...searchParams, ":limit": PAGE_SIZE + 1, ":offset": request.page * PAGE_SIZE },
  };
  const countQuery: Query = {
    sql: `SELECT count(*) AS total FROM ${table}${where}`,
    params: searchParams,
  };

  // The count is its own call, so a slow count on a big table can't take the rows down with it.
  const [results, total] = await Promise.all([
    runQueries(token, columns ? [rowsQuery] : [rowsQuery, columnsQuery], signal),
    runQueries(token, [countQuery], AbortSignal.any([signal, AbortSignal.timeout(COUNT_TIMEOUT_MS)])).then(
      ([count]) => ("rows" in count ? Number(count.rows[0].total) : null),
      () => null,
    ),
  ]);
  const rows = rowsOrThrow(results[0]);

  return {
    columns: columns ?? toColumns(results[1], rows),
    rows: rows.slice(0, PAGE_SIZE),
    hasMore: rows.length > PAGE_SIZE,
    total,
  };
}

export async function runSelect(token: string, sql: string): Promise<SqlResult> {
  const query = { sql: wrapSelect(sql) };
  const [result] = await runQueries(token, [query], AbortSignal.timeout(TIMEOUT_MS));
  return { rows: rowsOrThrow(result) };
}
