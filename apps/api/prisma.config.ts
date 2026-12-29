import { defineConfig } from "prisma/config";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { databaseUrl } from "./src/target.js";

function directUrl() {
  const values = parseEnv(readFileSync(new URL("../../.env.local", import.meta.url), "utf8"));
  return databaseUrl(values.DATABASE_URL_UNPOOLED, values.NEON_BRANCH_ID, false);
}

// Generation and validation must work offline, without any database credentials.
const offline = ["generate", "validate", "format"].includes(process.argv[2]);
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  ...(offline ? {} : { datasource: { url: directUrl() } }),
});
