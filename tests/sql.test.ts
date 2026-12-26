import { describe, expect, it } from "vitest";
import { likePattern, quoteIdentifier, tablesFromSchema, wrapSelect } from "@/lib/telegram/sql";
import { tokenProblem } from "@/lib/token";

describe("tokenProblem", () => {
  it("accepts a Serverless token", () => expect(tokenProblem("app123:Ab_c-9")).toBeNull());
  it("recognises a normal bot token", () =>
    expect(tokenProblem("123456:ABC")).toContain("normal API token"));
  it.each(["", "app:abc", "app1:", "app1:a/b", "app1:a:b", "app1/../x:a", "app1:abc\n", " app1:abc"])(
    "rejects %j",
    (token) => expect(tokenProblem(token)).not.toBeNull(),
  );
});

it("escapes double quotes in identifiers", () => {
  expect(quoteIdentifier('a"; DROP TABLE x; --')).toBe('"a""; DROP TABLE x; --"');
});

it("escapes LIKE wildcards", () => expect(likePattern("50%_\\")).toBe("%50\\%\\_\\\\%"));

it("reads table names from a schema and skips comments", () => {
  const source = `
    // export const a = table('old', {});
    /* table('older', {}) */
    export const users = table('users', { site: text('https://x') });
    export const b = table(
      "orders", {});
    export const c = table('sqlite_hidden', {});`;
  expect(tablesFromSchema(source)).toEqual(["orders", "users"]);
});

describe("wrapSelect", () => {
  it.each([
    "SELECT 1",
    "  select 1 ; ",
    "VALUES (1), (2)",
    "WITH x AS (SELECT 1) SELECT * FROM x",
    "SELECT ')' AS a, \"(\" AS b -- note )",
    "SELECT 'it''s' /* ( */",
  ])("accepts %j", (sql) => expect(wrapSelect(sql)).toContain("LIMIT 200"));

  it.each([
    "DELETE FROM users",
    "PRAGMA user_version = 1",
    "/**/ DELETE FROM users",
    "SELECT 1; DELETE FROM users",
    "SELECT 1;;",
    "SELECT 1) LIMIT 9999 --",
    "SELECT 1) UNION SELECT * FROM (SELECT 2",
    "SELECT 1) /*",
    "SELECT 'open",
    "SELECT [open",
    "SELECT (1",
    "SELECT 1\0",
    "selection",
  ])("rejects %j", (sql) => expect(() => wrapSelect(sql)).toThrow());
});
