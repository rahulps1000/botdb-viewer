import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/db/route";
import { createBots, startMock } from "@/mock/server";

const bots = createBots();
let server: Server;

beforeAll(async () => {
  server = await startMock(0, bots);
  vi.stubEnv("BOTDB_MOCK_PORT", String((server.address() as AddressInfo).port));
});
afterEach(() => vi.restoreAllMocks());
afterAll(() => {
  server.closeAllConnections();
  server.close();
});

async function call(body: unknown, token = "app1:mock", headers: Record<string, string> = {}) {
  const response = await POST(
    new Request("http://site.test/api/db", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, host: "site.test", ...headers },
      body: JSON.stringify(body),
    }),
  );
  const text = await response.text();
  return { status: response.status, headers: response.headers, text, body: JSON.parse(text) };
}

const count = (table: string) =>
  bots["app1:mock"].db.prepare(`SELECT count(*) AS n FROM ${table}`).get()?.n;

describe("browsing", () => {
  it("lists tables without internal ones", async () => {
    const { body, headers } = await call({ op: "tables" });
    expect(body).toEqual({
      tables: ["empty_table", 'odd "name"', "orders", "users"],
      source: "database",
    });
    expect(headers.get("cache-control")).toBe("no-store");
  });

  it("handles an empty database", async () => {
    expect((await call({ op: "tables" }, "app2:empty")).body.tables).toEqual([]);
  });

  it("pages through rows with a total", async () => {
    const first = (await call({ op: "rows", table: "orders" })).body;
    expect(first).toMatchObject({ hasMore: true, total: 120 });
    expect(first.rows).toHaveLength(50);
    expect(first.columns[0]).toEqual({ name: "id", type: "INTEGER", primaryKey: true });
    const last = (await call({ op: "rows", table: "orders", page: 2 })).body;
    expect(last.rows).toHaveLength(20);
    expect(last.hasMore).toBe(false);
  });

  it("gives columns for an empty table and opens oddly named ones", async () => {
    const empty = (await call({ op: "rows", table: "empty_table" })).body;
    expect(empty).toMatchObject({ rows: [], total: 0 });
    expect(empty.columns).toHaveLength(2);
    const odd = (await call({ op: "rows", table: 'odd "name"', search: "work" })).body;
    expect(odd.rows).toEqual([{ id: 1, select: "works" }]);
  });

  it("shortens long text, describes binary values and leaves HTML as text", async () => {
    const { rows } = (await call({ op: "rows", table: "users" })).body;
    expect(rows[0].avatar).toBe("[binary, 4 bytes]");
    expect(rows[1].name).toBe("<img src=x onerror=alert(1)>");
    expect(rows[4].name).toMatch(/… \[shortened, 5000 characters\]$/);
  });

  it("searches literally and sorts by real columns only", async () => {
    const found = (await call({ op: "rows", table: "users", search: "50% off_" })).body;
    expect(found).toMatchObject({ total: 1, rows: [{ id: 3 }] });
    const sort = { column: "price", direction: "desc" };
    expect((await call({ op: "rows", table: "orders", sort })).body.rows[0].id).toBe(120);
    const bad = await call({ op: "rows", table: "orders", sort: { ...sort, column: "nope" } });
    expect(bad.status).toBe(400);
  });

  it("shows rows without a total when counting fails", async () => {
    const realFetch = fetch;
    vi.spyOn(globalThis, "fetch").mockImplementation((url, init) =>
      String(init?.body).includes("count(*)") ? Promise.reject(new Error()) : realFetch(url, init),
    );
    const { body } = await call({ op: "rows", table: "orders" });
    expect(body.total).toBeNull();
    expect(body.rows).toHaveLength(50);
  });
});

it("uses both fallbacks when schema queries are blocked", async () => {
  const token = "app3:blocked";
  expect((await call({ op: "tables" }, token)).body).toEqual({
    tables: ["orders", "users"],
    source: "schema",
  });
  const { columns } = (await call({ op: "rows", table: "orders" }, token)).body;
  expect(columns).toEqual([{ name: "id" }, { name: "user_id" }, { name: "item" }, { name: "price" }]);
});

describe("SQL", () => {
  it("runs a SELECT and stops at 200 rows", async () => {
    const { body } = await call({ op: "sql", sql: "SELECT a.id FROM orders a, orders b" });
    expect(body.rows).toHaveLength(200);
  });

  it.each([
    "DELETE FROM users",
    "WITH x AS (SELECT 1) DELETE FROM users",
    "WITH x AS (SELECT 1) DELETE FROM users RETURNING *",
    "WITH x AS (SELECT 1) INSERT INTO users (name) VALUES ('x')",
    "WITH x AS (SELECT 1) UPDATE users SET name = 'x' RETURNING *",
    "SELECT 1; DELETE FROM users",
    "SELECT 1); DELETE FROM users; --",
    "SELECT 1) LIMIT 9999 --",
    "SELECT * FROM (DELETE FROM users RETURNING *)",
  ])("blocks %j", async (sql) => {
    const before = [count("users"), bots["app1:mock"].db.prepare("SELECT * FROM users").all()];
    const { status } = await call({ op: "sql", sql });
    expect([400, 422]).toContain(status);
    expect([count("users"), bots["app1:mock"].db.prepare("SELECT * FROM users").all()]).toEqual(before);
  });
});

describe("requests and errors", () => {
  it.each([
    [{ origin: "https://evil.test" }],
    [{ origin: "null" }],
    [{ "sec-fetch-site": "cross-site" }],
    [{ "sec-fetch-site": "same-site" }],
  ])("rejects cross-origin request %j", async (headers) => {
    expect((await call({ op: "tables" }, "app1:mock", headers)).status).toBe(403);
  });

  it("allows the site's own requests", async () => {
    const headers = { origin: "http://site.test", "sec-fetch-site": "same-origin" };
    expect((await call({ op: "tables" }, "app1:mock", headers)).status).toBe(200);
  });

  it.each([null, {}, { op: "run", code: "x" }, { op: "tables", module: "x" }, { op: "rows", table: "" }])(
    "rejects invalid body %j",
    async (body) => expect((await call(body)).status).toBe(400),
  );

  it("never calls Telegram with a badly formed token", async () => {
    const spy = vi.spyOn(globalThis, "fetch");
    expect((await call({ op: "tables" }, "app1/../../x:y")).status).toBe(401);
    expect(spy).not.toHaveBeenCalled();
  });

  it("reports a timeout", async () => {
    const realTimeout = AbortSignal.timeout.bind(AbortSignal);
    const spy = vi.spyOn(AbortSignal, "timeout").mockImplementation(() => realTimeout(50));
    const { status, body } = await call({ op: "tables" }, "app4:slow");
    expect(spy).toHaveBeenCalledWith(25_000);
    expect(status).toBe(504);
    expect(body.error.code).toBe("timeout");
  });

  it("stops counting when the whole request runs out of time", async () => {
    const realTimeout = AbortSignal.timeout.bind(AbortSignal);
    vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => realTimeout(ms === 25_000 ? 500 : 4000));
    const realFetch = globalThis.fetch;
    vi.spyOn(globalThis, "fetch").mockImplementation((url, init) =>
      String(init?.body).includes("count(*)")
        ? new Promise((_, reject) => init?.signal?.addEventListener("abort", () => reject(new Error("aborted"))))
        : realFetch(url, init),
    );
    const start = performance.now();
    const { body } = await call({ op: "rows", table: "users", search: "a" });
    expect(body.total).toBeNull();
    expect(performance.now() - start).toBeLessThan(2000);
  });

  it("keeps the token out of errors, URLs and logs", async () => {
    const secret = "SuperSecret123";
    const token = `app1:${secret}`;
    const logs = (["log", "info", "warn", "error", "debug"] as const).map((level) =>
      vi.spyOn(console, level).mockImplementation(() => {}),
    );
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const answers: (() => Promise<Response>)[] = [
      async () => Response.json({ ok: false, description: `bad ${token}`, error_type: "X" }),
      async () => Response.json({ ok: false, description: `bad ${secret}` }, { status: 500 }),
      async () => new Response(`<html>${token}</html>`, { status: 502 }),
      async () => Response.json({ ok: true, result: { result: token } }),
      async () => Response.json({ ok: false, error_type: "APP_NOT_FOUND" }, { status: 404 }),
      async () => {
        throw new Error(token);
      },
    ];
    for (const answer of answers) {
      fetchSpy.mockImplementationOnce(answer);
      const { status, text } = await call({ op: "tables" }, token);
      expect(status).toBeGreaterThanOrEqual(400);
      expect(text).not.toContain(secret);
    }
    for (const [url] of fetchSpy.mock.calls) expect(String(url)).not.toContain(secret);
    for (const log of logs) expect(log).not.toHaveBeenCalled();
  });
});

it("ignores the mock setting in production and calls only Telegram's host", async () => {
  vi.stubEnv("NODE_ENV", "production");
  const spy = vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async () => Response.json({ ok: true, result: { result: [{ rows: [] }] } }));
  await call({ op: "tables" });
  expect(spy.mock.calls[0][0]).toBe("https://cloud.telegram.org/app1/manage/run");
  vi.stubEnv("NODE_ENV", "test");
});
