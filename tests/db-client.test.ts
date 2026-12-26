import { expect, it, vi } from "vitest";
import { callDb } from "@/lib/db-client";

it("tells a rate-limited visitor to wait", async () => {
  vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("Too Many Requests", { status: 429 }));
  await expect(callDb("app1:mock", { op: "tables" })).rejects.toThrow("Wait a minute, then try again.");
});
