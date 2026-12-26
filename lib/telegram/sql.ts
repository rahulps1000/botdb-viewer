import { SQL_ROW_LIMIT } from "@/lib/api";
import { DbError } from "./errors";

export function quoteIdentifier(name: string): string {
  return `"${name.replaceAll('"', '""')}"`;
}

/** A LIKE pattern that finds `text` literally. Use with ESCAPE '\'. */
export function likePattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, "\\$&")}%`;
}

/**
 * Turns a user's query into a read-only one: the query becomes a subquery, where SQLite's
 * grammar allows no write statements. The checks stop it from breaking out of the brackets.
 */
export function wrapSelect(input: string): string {
  const sql = input.trim().replace(/;$/, "").trim();
  const reject = (message: string): never => {
    throw new DbError("bad_request", message);
  };

  if (!/^(select|with|values)\b/i.test(sql)) {
    reject("Only SELECT, WITH and VALUES queries can run here. This viewer is read-only.");
  }
  if (sql.includes(";")) {
    reject("Run one query at a time, without semicolons inside it.");
  }
  if (sql.includes("\0")) reject("The query contains an invalid character.");

  // Remove quoted text and comments, then check what is left. An unclosed one stays and is rejected.
  const code = sql.replace(
    /'(?:[^']|'')*'|"(?:[^"]|"")*"|`(?:[^`]|``)*`|\[[^\]]*\]|--[^\n]*|\/\*[\s\S]*?\*\//g,
    " ",
  );
  if (/['"`[]|\/\*/.test(code)) reject("The query has an unclosed quote or comment.");

  let depth = 0;
  for (const char of code) {
    if (char === "(") depth++;
    if (char === ")" && --depth < 0) break;
  }
  if (depth !== 0) reject("The query's brackets don't match.");

  // The line break ends a trailing "--" comment before our closing bracket.
  return `SELECT * FROM (\n${sql}\n) LIMIT ${SQL_ROW_LIMIT}`;
}

/** Table names declared in a deployed schema.js. */
export function tablesFromSchema(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const names = [...code.matchAll(/\btable\(\s*(['"`])(.+?)\1/g)].map((match) => match[2]);
  return [...new Set(names)].filter((name) => !name.startsWith("sqlite_")).sort();
}
