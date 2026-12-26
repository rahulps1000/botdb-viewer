import { z } from "zod";

export const PAGE_SIZE = 50;
export const SQL_ROW_LIMIT = 200;

export const dbRequestSchema = z.discriminatedUnion("op", [
  z.strictObject({ op: z.literal("tables") }),
  z.strictObject({
    op: z.literal("rows"),
    table: z.string().min(1).max(500),
    page: z.int().min(0).max(10_000_000).default(0),
    search: z.string().max(200).default(""),
    sort: z
      .strictObject({ column: z.string().min(1).max(500), direction: z.enum(["asc", "desc"]) })
      .optional(),
  }),
  z.strictObject({ op: z.literal("sql"), sql: z.string().min(1).max(10_000) }),
]);

export type DbRequest = z.input<typeof dbRequestSchema>;
export type RowsRequest = Extract<z.output<typeof dbRequestSchema>, { op: "rows" }>;
export type RowsQuery = Omit<RowsRequest, "op">;
export type Sort = NonNullable<RowsRequest["sort"]>;

export type Cell = string | number | boolean | null;
export type Row = Record<string, Cell>;
/** `type` is missing when column details are blocked and names come from the first row. */
export type Column = { name: string; type?: string; primaryKey?: boolean };

export type TablesResult = {
  tables: string[];
  /** "schema": read from the deployed code because the database's own list was blocked. */
  source: "database" | "schema";
};
/** `total` is null when the rows loaded but counting them failed. */
export type RowsResult = { columns: Column[]; rows: Row[]; hasMore: boolean; total: number | null };
export type SqlResult = { rows: Row[] };

export type ErrorCode =
  | "bad_request"
  | "invalid_token"
  | "query_failed"
  | "timeout"
  | "unavailable"
  | "unexpected";
export type ErrorResult = { error: { code: ErrorCode; message: string } };
