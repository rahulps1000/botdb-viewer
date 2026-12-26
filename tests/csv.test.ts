import { expect, it } from "vitest";
import { toCsv } from "@/lib/csv";
import { getDemoRows } from "@/lib/demo-data";

it("quotes fields and leaves NULL empty", () => {
  expect(toCsv(["a", 'b"'], [{ a: 'x,"y"', 'b"': null }, { a: "line\nbreak", 'b"': 1.5 }])).toBe(
    'a,"b"""\r\n"x,""y""",\r\n"line\nbreak",1.5\r\n',
  );
});

it.each(["=1+1", "+1", "-1", "@SUM(A1)", "\tx", "\rx"])("stops %j from running as a formula", (text) => {
  expect(toCsv(["a"], [{ a: text }]).split("\r\n")[1].replace(/^"/, "")).toMatch(/^'/);
  expect(toCsv([text], []).replace(/^"/, "")).toMatch(/^'/);
});

it("keeps real negative numbers as numbers", () => {
  expect(toCsv(["a"], [{ a: -5 }])).toBe("a\r\n-5\r\n");
});

it("searches and sorts the demo data like the real database", () => {
  const query = { table: "orders", page: 0, search: "" };
  expect(getDemoRows({ ...query, search: "LEMON" }).rows.every((row) => row.item === "Lemon tart")).toBe(true);
  expect(getDemoRows({ ...query, search: "nothing like this" })).toMatchObject({ rows: [], total: 0 });
  expect(getDemoRows({ ...query, sort: { column: "id", direction: "desc" } }).rows[0].id).toBe(132);
  expect(getDemoRows({ ...query, sort: { column: "note", direction: "asc" } }).rows[0].note).toBeNull();
  expect(getDemoRows(query).rows[0].id).toBe(1);
});
