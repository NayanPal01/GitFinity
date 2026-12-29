import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { z } from "zod";
import { databaseUrl } from "./target.js";

const options = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  FRONTEND_URL: z.enum(["http://127.0.0.1:5173", "http://localhost:5173"]).default("http://127.0.0.1:5173"),
});

export function parseConfig(values: Record<string, string | undefined>) {
  const result = options.safeParse(values);
  if (!result.success) throw new Error("Invalid local API port or frontend origin.");
  return {
    port: result.data.PORT,
    origin: result.data.FRONTEND_URL,
    database: databaseUrl(values.DATABASE_URL, values.NEON_BRANCH_ID, true),
  };
}

export function loadConfig() {
  // The API never loads the repository's migration credentials.
  const path = new URL("../.env.local", import.meta.url);
  return parseConfig(parseEnv(readFileSync(path, "utf8")));
}
