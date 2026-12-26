// Starts the mock Telegram server, then the site pointed at it.
import { spawn } from "node:child_process";
import { createBots, startMock } from "./server.ts";

const port = 8787;
await startMock(port);
console.log(`Mock Telegram server ready. Test tokens: ${Object.keys(createBots()).join(", ")}`);
spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, BOTDB_MOCK_PORT: String(port) },
}).on("exit", (code) => process.exit(code ?? 0));
