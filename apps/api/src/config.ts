import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { z } from "zod";
import { databaseUrl } from "./target.js";

const options = z.object({
  PORT: z.literal("3001").default("3001"),
  FRONTEND_URL: z.literal("http://127.0.0.1:5173").default("http://127.0.0.1:5173"),
  GITHUB_CLIENT_ID: z.string().regex(/^[a-zA-Z0-9_]{10,100}$/),
  GITHUB_CLIENT_SECRET: z.string().regex(/^[!-~]{32,255}$/),
});

export function parseConfig(values: Record<string, string | undefined>) {
  const result = options.safeParse(values);
  if (!result.success) throw new Error("Check GitHub credentials and the registered loopback URLs.");
  return {
    port: Number(result.data.PORT),
    clientId: result.data.GITHUB_CLIENT_ID,
    clientSecret: result.data.GITHUB_CLIENT_SECRET,
    origin: result.data.FRONTEND_URL,
    database: databaseUrl(values.DATABASE_URL, values.NEON_BRANCH_ID, true),
  };
}

export function loadConfig() {
  // The API never loads the repository's migration credentials.
  const path = new URL("../.env.local", import.meta.url);
  return parseConfig(parseEnv(readFileSync(path, "utf8")));
}
