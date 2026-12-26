import { dbRequestSchema, type ErrorCode, type ErrorResult } from "@/lib/api";
import { DbError, getRows, listTables, runSelect } from "@/lib/telegram";
import { tokenProblem } from "@/lib/token";

export const maxDuration = 30;

const STATUS: Record<ErrorCode, number> = {
  bad_request: 400,
  invalid_token: 401,
  query_failed: 422,
  unexpected: 502,
  unavailable: 502,
  timeout: 504,
};

function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function fail(code: ErrorCode, message: string, status = STATUS[code]) {
  return reply({ error: { code, message } } satisfies ErrorResult, status);
}

function isCrossOrigin(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return true;
  const origin = request.headers.get("origin");
  if (!origin) return false;
  return !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host");
}

// Nothing in this file may log the request: it holds the token, queries and database rows.
export async function POST(request: Request) {
  if (isCrossOrigin(request)) {
    return fail("bad_request", "Requests from other sites aren't allowed.", 403);
  }

  const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const problem = tokenProblem(token);
  if (problem) return fail("invalid_token", problem);

  const parsed = dbRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("bad_request", "The request wasn't valid.");
  const input = parsed.data;

  try {
    switch (input.op) {
      case "tables":
        return reply(await listTables(token));
      case "rows":
        return reply(await getRows(token, input));
      case "sql":
        return reply(await runSelect(token, input.sql));
    }
  } catch (error) {
    if (error instanceof DbError) return fail(error.code, error.message);
    return fail("unexpected", "Something went wrong on this site. Try again.");
  }
}
