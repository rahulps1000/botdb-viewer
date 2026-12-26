import { expect, test } from "@playwright/test";
import { connect, expectNoSidewaysScroll, heading, openTable, tokenField } from "./helpers";

test("connects, browses, pages and opens a row", async ({ page }) => {
  await connect(page);
  await expect(page).toHaveURL("/viewer");
  await expect(page.getByText("This table is empty")).toBeVisible();

  await openTable(page, "orders");
  await expect(page.getByText("1 to 50 of 120")).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("51 to 100 of 120")).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("101 to 120 of 120")).toBeVisible();
  await expect(page.getByRole("button", { name: "Next", exact: true })).toBeDisabled();

  await page.getByRole("button", { name: "Open row: 101" }).press("Enter");
  const details = page.getByRole("dialog", { name: "Row details" });
  await expect(details.getByText("Item 101")).toBeVisible();
  await details.getByRole("button", { name: "Close" }).click();
  await expect(details).toBeHidden();
  await expectNoSidewaysScroll(page);
});

test("shows HTML from the database as text", async ({ page }) => {
  await connect(page);
  await openTable(page, "users");
  await expect(page.getByRole("cell", { name: "<img src=x onerror=alert(1)>" })).toBeVisible();
  await expect(page.locator("main img")).toHaveCount(0);
});

test("keeps the token out of storage, cookies and URLs", async ({ page, context }) => {
  const urls: string[] = [];
  const logs: string[] = [];
  page.on("request", (request) => urls.push(request.url()));
  page.on("console", (message) => logs.push(message.text()));
  await connect(page);
  await openTable(page, "orders");
  await expect(page.getByText("1 to 50 of 120")).toBeVisible();

  const stored = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, history.state]));
  expect(stored + urls.join() + logs.join()).not.toContain("app1:mock");
  expect(await context.cookies()).toEqual([]);

  await page.reload();
  await expect(page).toHaveURL("/");
  await expect(tokenField(page)).toHaveValue("");
});

test("disconnects, even while a refresh is still loading", async ({ page }) => {
  await connect(page);
  await openTable(page, "orders");
  await expect(page.getByText("1 to 50 of 120")).toBeVisible();
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("/api/db", async (route) => {
    await held;
    await route.continue().catch(() => {});
  });
  await page.getByRole("button", { name: "Refresh" }).click();
  await page.getByRole("button", { name: "Disconnect" }).click();
  await expect(page).toHaveURL("/");
  const late = page.waitForResponse("/api/db");
  release();
  await late;
  // Reopen the viewer without a page load. It must send the user back, as the session is gone.
  await page.evaluate(() => (window as unknown as { next: { router: { push(url: string): void } } }).next.router.push("/viewer"));
  await page.waitForTimeout(1000);
  await expect(page).toHaveURL("/");
});

test("explains rejected and wrong kinds of token", async ({ page }) => {
  await connect(page, "123456:ABC");
  const alert = page.getByRole("alert").filter({ hasText: "Couldn't connect" });
  await expect(alert).toContainText("normal API token");
  await tokenField(page).fill("app9:unknown");
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await expect(alert).toContainText("Telegram rejected this token");
});

test("explains an empty database", async ({ page }) => {
  await connect(page, "app2:empty");
  await expect(page.getByText("This database has no tables")).toBeVisible();
});

test("falls back to the deployed schema when table details are blocked", async ({ page }) => {
  await connect(page, "app3:blocked");
  await expect(heading(page, "orders")).toBeVisible();
  await expect(page.getByText("1 to 50 of 120")).toBeVisible();
});

test("explains timeouts and lost connections, and can retry", async ({ page }) => {
  await connect(page);
  await expect(page.getByText("This table is empty")).toBeVisible();
  await page.route("/api/db", (route) =>
    route.fulfill({ status: 504, json: { error: { code: "timeout", message: "Try again." } } }),
  );
  await openTable(page, "orders");
  await expect(page.getByText("Telegram took too long")).toBeVisible();
  await page.unroute("/api/db");
  await page.route("/api/db", (route) => route.abort());
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("No connection")).toBeVisible();
  await page.unroute("/api/db");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("1 to 50 of 120")).toBeVisible();
});

test("ignores a late answer for a table the user has left", async ({ page }) => {
  await connect(page);
  await expect(page.getByText("This table is empty")).toBeVisible();
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("/api/db", async (route) => {
    if (route.request().postDataJSON().table === "orders") await held;
    await route.continue().catch(() => {});
  });
  await openTable(page, "orders");
  await expect(page.getByText("Loading…")).toBeVisible();
  await openTable(page, "users");
  await expect(page.getByText("1 to 5 of 5")).toBeVisible();
  release();
  await page.waitForTimeout(300);
  await expect(page.getByText("1 to 5 of 5")).toBeVisible();
  await expect(page.getByRole("cell", { name: "Asha" })).toBeVisible();
});

test("demo mode works without any API call", async ({ page }) => {
  const calls: string[] = [];
  page.on("request", (request) => request.url().includes("/api/") && calls.push(request.url()));
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByText("Demo data")).toBeVisible();
  await expect(page.getByText("1 to 50 of 240")).toBeVisible();
  await openTable(page, "orders");
  await expect(page.getByText("1 to 50 of 132")).toBeVisible();
  await page.getByRole("button", { name: "Refresh" }).click();
  await expect(page.getByText("1 to 50 of 132")).toBeVisible();
  await expectNoSidewaysScroll(page);
  expect(calls).toEqual([]);
});

test("switches theme and remembers it", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).toHaveClass(/light/);
  await page.getByRole("button", { name: "Change theme" }).click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await expect(html).toHaveClass(/dark/);
  await page.reload();
  await expect(html).toHaveClass(/dark/);
  await page.getByRole("button", { name: "Change theme" }).click();
  await page.getByRole("menuitemradio", { name: "System" }).click();
  await expect(html).toHaveClass(/light/);
});
