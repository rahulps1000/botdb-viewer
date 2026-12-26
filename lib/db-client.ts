import type {
  DbRequest,
  ErrorCode,
  ErrorResult,
  RowsResult,
  SqlResult,
  TablesResult,
} from "./api";

type ResultFor<T extends DbRequest> = T extends { op: "tables" }
  ? TablesResult
  : T extends { op: "rows" }
    ? RowsResult
    : SqlResult;

export class RequestError extends Error {
  constructor(
    readonly code: ErrorCode | "offline",
    message: string,
  ) {
    super(message);
  }
}

/** Calls our API route. The token goes only in the Authorization header. */
export async function callDb<T extends DbRequest>(
  token: string,
  request: T,
  signal?: AbortSignal,
): Promise<ResultFor<T>> {
  const response = await fetch("/api/db", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal,
  }).catch(() => {
    throw new RequestError(
      "offline",
      navigator.onLine
        ? "Couldn't reach this site. Check your connection, then try again."
        : "You're offline. Reconnect to the internet, then try again.",
    );
  });
  if (response.status === 429) {
    // Comes from the host's rate limit as plain text, not from our API route.
    throw new RequestError("unexpected", "Too many requests. Wait a minute, then try again.");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    const error = (body as ErrorResult | null)?.error;
    throw new RequestError(
      error?.code ?? "unexpected",
      error?.message ?? `This site had a problem (HTTP ${response.status}). Try again.`,
    );
  }
  return body;
}
