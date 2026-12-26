import type { ErrorCode } from "@/lib/api";

/** An error whose message is safe to show to the user. */
export class DbError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
  }
}
