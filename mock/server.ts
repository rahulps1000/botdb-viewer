// A stand-in for cloud.telegram.org that runs the reader module against real SQLite.
import { createServer, type Server } from "node:http";
import { DatabaseSync } from "node:sqlite";

type Bot = { db: DatabaseSync; schema: string; blockSchema?: boolean; hang?: boolean };

const SCHEMA = `import { table, integer, text } from 'sdk/db';
// export const old = table('commented_out', {});
export const users = table('users', { id: integer('id').primaryKey() });
export const orders = table("orders", { id: integer('id').primaryKey() });
`;

function seed(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, is_admin INTEGER, settings TEXT, avatar BLOB, joined_at INTEGER);
    CREATE TABLE orders (id INTEGER PRIMARY KEY, user_id INTEGER, item TEXT, price REAL);
    CREATE TABLE empty_table (id INTEGER PRIMARY KEY, note TEXT);
    CREATE TABLE "odd ""name""" (id INTEGER PRIMARY KEY, "select" TEXT);
    INSERT INTO "odd ""name""" VALUES (1, 'works');
    INSERT INTO users (name, is_admin, settings, avatar, joined_at) VALUES
      ('Asha', 1, '{"lang":"en"}', x'89504e47', 1760000000),
      ('<img src=x onerror=alert(1)>', 0, NULL, NULL, 1760000100),
      ('50% off_sale', 0, NULL, NULL, 1760000200),
      ('=HYPERLINK("http://example.com")', 0, NULL, NULL, 1760000300);
  `);
  db.prepare("INSERT INTO users (name) VALUES (?)").run("long ".repeat(1000));
  const order = db.prepare("INSERT INTO orders VALUES (?, ?, ?, ?)");
  for (let id = 1; id <= 120; id++) order.run(id, (id % 5) + 1, `Item ${id}`, id * 1.5);
  return db;
}

export function createBots(): Record<string, Bot> {
  return {
    "app1:mock": { db: seed(), schema: SCHEMA },
    "app2:empty": { db: new DatabaseSync(":memory:"), schema: "" },
    "app3:blocked": { db: seed(), schema: SCHEMA, blockSchema: true },
    "app4:slow": { db: seed(), schema: SCHEMA, hang: true },
  };
}

type RunBody = { module: string; sources: Record<string, string>; args: object };

async function run(bot: Bot, { module, sources, args }: RunBody) {
  const db = {
    all: async (sql: string, params: Record<string, string | number>) => {
      if (bot.blockSchema && /sqlite_master|pragma_/i.test(sql)) throw new Error("not authorized");
      return bot.db.prepare(sql).all(params);
    },
  };
  const code = sources[module]
    .replace("import { db } from 'sdk'", "")
    .replace("export default async function", "return async function");
  const main = new Function("db", code)(db);
  return { result: JSON.parse(JSON.stringify(await main(args))), log: [], time: 0.01 };
}

export function startMock(port: number, bots = createBots()): Promise<Server> {
  const server = createServer(async (request, response) => {
    const send = (status: number, body: object) => {
      response.writeHead(status, { "Content-Type": "application/json" });
      response.end(JSON.stringify(body));
    };
    const fail = (status: number, type: string, description: string) =>
      send(status, { ok: false, description, error_code: status, error_type: type });

    const token = request.headers.authorization?.replace("Bearer ", "") ?? "";
    const [, app, action] = request.url?.match(/^\/(app\d+)\/manage\/(run|get)$/) ?? [];
    const bot = bots[token];
    if (!bot || token.split(":")[0] !== app) return fail(404, "APP_NOT_FOUND", "App not found");
    if (bot.hang) return;

    if (action === "get") {
      return send(200, { ok: true, result: { revision: 1, canonical_modules: { schema: bot.schema } } });
    }
    let body = "";
    for await (const chunk of request) body += chunk;
    try {
      send(200, { ok: true, result: await run(bot, JSON.parse(body)) });
    } catch (error) {
      fail(400, "RUN_ERROR", String(error));
    }
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}
