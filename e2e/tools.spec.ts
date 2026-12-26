import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { connect, expectNoSidewaysScroll, openTable } from "./helpers";

test("searches, explains no results and clears", async ({ page }) => {
  await connect(page);
  await openTable(page, "users");
  const search = page.getByRole("searchbox", { name: "Search users" });
  await expect(search).toBeInViewport();
  await search.fill("50% off_");
  await expect(page.getByText("1 to 1 of 1")).toBeVisible();
  await expect(page.getByRole("cell", { name: "50% off_sale" })).toBeVisible();
  await search.fill("no such text");
  await expect(page.getByText("No rows match your search")).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page.getByText("1 to 5 of 5")).toBeVisible();
  await search.fill("Asha");
  await openTable(page, "orders");
  await expect(page.getByRole("searchbox", { name: "Search orders" })).toHaveValue("");
  await expect(page.getByText("1 to 50 of 120")).toBeVisible();
});

test("sorts by keyboard and keeps focus on the header", async ({ page }) => {
  await connect(page);
  await openTable(page, "orders");
  const header = page.getByRole("columnheader", { name: "id integer", exact: false }).first();
  const button = header.getByRole("button");
  await button.press("Enter");
  await expect(header).toHaveAttribute("aria-sort", "ascending");
  await button.press("Enter");
  await expect(header).toHaveAttribute("aria-sort", "descending");
  await expect(page.getByRole("button", { name: "Open row: 120" })).toBeVisible();
  await expect(page.getByText("sorted by id, descending")).toBeAttached();
  await expect(button).toBeFocused();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("button", { name: "Open row: 70" })).toBeVisible();
  await button.press("Enter");
  await expect(header).not.toHaveAttribute("aria-sort");
  await expect(page.getByText("1 to 50 of 120")).toBeVisible();
});

test("hides columns and exports only what is visible", async ({ page }) => {
  await connect(page);
  await openTable(page, "users");
  await page.getByRole("button", { name: "Columns" }).click();
  for (const name of ["id", "is_admin", "settings", "joined_at"]) {
    await page.getByRole("menuitemcheckbox", { name, exact: true }).click();
  }
  await page.keyboard.press("Escape");
  await expect(page.getByRole("columnheader")).toHaveCount(2);

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("users.csv");
  const csv = readFileSync(await file.path(), "utf8");
  expect(csv).toContain("\uFEFFname,avatar\r\nAsha,\"[binary, 4 bytes]\"\r\n");
  expect(csv).toContain('"\'=HYPERLINK(""http://example.com"")"');
  expect(csv).toContain("<img src=x onerror=alert(1)>");
  await expect(page.getByText("Exported 5 rows")).toBeVisible();

  // Row details still show every column.
  await page.getByRole("button", { name: "Open row: Asha" }).click();
  await expect(page.getByRole("dialog").getByText("joined_at")).toBeVisible();
});

test("closing row details returns to the row", async ({ page }) => {
  await connect(page);
  await openTable(page, "orders");
  const row = page.getByRole("button", { name: "Open row: 3", exact: true });
  await row.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(row).toBeFocused();
});

test("runs SELECT and blocks writes", async ({ page }) => {
  await connect(page);
  await openTable(page, "orders");
  await page.getByRole("tab", { name: "SQL" }).click();
  const query = page.getByLabel("Read-only SQL query");
  const run = page.getByRole("button", { name: "Run query" });

  await query.fill("SELECT item, price * 2 AS double FROM orders ORDER BY id DESC LIMIT 3;");
  await run.click();
  await expect(page.getByText("3 rows")).toBeVisible();
  await expect(page.getByRole("cell", { name: "360" })).toBeVisible();
  await expectNoSidewaysScroll(page);

  await query.fill("SELECT a.id FROM orders a, orders b");
  await run.click();
  await expect(page.getByText("First 200 rows")).toBeVisible();

  await query.fill("DELETE FROM orders");
  await run.click();
  await expect(page.getByText("This viewer is read-only")).toBeVisible();
  await query.fill("SELECT nope FROM orders");
  await run.click();
  await expect(page.getByText("Couldn't run this query")).toBeVisible();
  await expect(page.getByText("no such column: nope")).toBeVisible();

  // Switching tabs keeps both the table and the query.
  await page.getByRole("tab", { name: "Rows" }).click();
  await expect(page.getByText("1 to 50 of 120")).toBeVisible();
  await page.getByRole("tab", { name: "SQL" }).click();
  await expect(query).toHaveValue("SELECT nope FROM orders");
});

test("demo mode searches and sorts, and explains that SQL needs a real bot", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await openTable(page, "orders");
  await page.getByRole("searchbox").fill("lemon");
  await expect(page.getByText("1 to 27 of 27")).toBeVisible();
  await page.getByRole("tab", { name: "SQL" }).click();
  await expect(page.getByText("SQL needs a real bot")).toBeVisible();
});
