import { z } from "zod";
import type { Row } from "@/lib/api";
import { tokenProblem } from "@/lib/token";
import { DbError } from "./errors";
import { READER_MODULE, READER_MODULE_NAME } from "./reader-module";

const TELEGRAM_URL = "https://cloud.telegram.org";

export type Query = { sql: string; params?: Record<string, string | number> };
export type QueryResult = { rows: Row[] } | { error: string };

const envelopeSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), result: z.unknown() }),
  z.object({
    ok: z.literal(false),
    description: z.string().optional(),
    error_type: z.string().optional(),
  }),
]);

const cellSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);
const runSchema = z.object({
  result: z.array(
    z.union([
      z.object({ rows: z.array(z.record(z.string(), cellSchema)) }),
      z.object({ error: z.string() }),
    ]),
  ),
});
const deployedSchema = z.object({ canonical_modules: z.record(z.string(), z.unknown()) });

/** Development can use the local mock server. The host is never configurable beyond that. */
function baseUrl(): string {
  const mockPort = Number(process.env.BOTDB_MOCK_PORT);
  if (process.env.NODE_ENV !== "production" && mockPort) return `http://127.0.0.1:${mockPort}`;
  return TELEGRAM_URL;
}

async function request(
  token: string,
  path: "/run" | "/get",
  signal: AbortSignal,
  body?: object,
): Promise<unknown> {
  const problem = tokenProblem(token);
  if (problem) throw new DbError("invalid_token", problem);
  const [appId, secret] = token.split(":");

  let status: number;
  let text: string;
  try {
    const response = await fetch(`${baseUrl()}/${appId}/manage${path}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
      cache: "no-store",
      redirect: "error",
      signal,
    });
    status = response.status;
    text = await response.text();
  } catch {
    if (signal.aborted) {
      throw new DbError("timeout", "Telegram took too long to answer. Try again, or ask for less data.");
    }
    throw new DbError("unavailable", "Couldn't reach Telegram. Try again in a minute.");
  }

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    // Not JSON: handled below as an answer we don't understand.
  }
  const envelope = envelopeSchema.safeParse(json).data;
  if (envelope?.ok) return envelope.result;

  if (status === 401 || status === 403 || envelope?.error_type === "APP_NOT_FOUND") {
    throw new DbError(
      "invalid_token",
      "Telegram rejected this token. Copy the access token from @BotFather again, and check that Serverless is switched on.",
    );
  }
  if (!envelope) {
    throw new DbError(
      "unavailable",
      `Telegram sent an answer this site doesn't understand (HTTP ${status}). Try again in a minute.`,
    );
  }
  const detail = (envelope.description ?? "no details given").replaceAll(secret, "[hidden]").slice(0, 500);
  const type = envelope.error_type ? ` (${envelope.error_type})` : "";
  throw new DbError("unexpected", `Telegram reported an error: ${detail}${type}`);
}

/** Runs read queries in one call. A query that fails gives an error entry instead of throwing. */
export async function runQueries(
  token: string,
  queries: Query[],
  signal: AbortSignal,
): Promise<QueryResult[]> {
  const result = runSchema.safeParse(
    await request(token, "/run", signal, {
      module: READER_MODULE_NAME,
      sources: { [READER_MODULE_NAME]: READER_MODULE },
      args: { queries: queries.map(({ sql, params }) => ({ sql, params: params ?? {} })) },
      ctx: {},
    }),
  );
  if (!result.success || result.data.result.length !== queries.length) {
    throw new DbError("unexpected", "Telegram's answer wasn't in the expected format.");
  }
  return result.data.result;
}

/** Source of the bot's deployed schema, or null when none is deployed. */
export async function getSchemaSource(token: string, signal: AbortSignal): Promise<string | null> {
  const result = deployedSchema.safeParse(await request(token, "/get", signal));
  if (!result.success) {
    throw new DbError("unexpected", "Telegram's answer wasn't in the expected format.");
  }
  const source = result.data.canonical_modules.schema;
  return typeof source === "string" ? source : null;
}
