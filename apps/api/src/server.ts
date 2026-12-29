import { createServer } from "node:http";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { createDatabase, checkDatabase } from "./database.js";
import { github } from "./github.js";
import { sessions } from "./sessions.js";
import { profiles } from "./profiles.js";

function main() {
  const config = loadConfig();
  const db = createDatabase(config.database);
  const app = createApp({ origin: config.origin, ready: () => checkDatabase(db),
    profileStore: profiles(db),
    auth: { github: github(config), sessions: sessions(db) } });
  const server = createServer({ headersTimeout: 10000, requestTimeout: 15000 }, app);
  server.on("error", () => {
    console.error("Cannot start local API listener. Check the port.");
    process.exitCode = 1;
    void db.$disconnect();
  });
  server.listen(config.port, "127.0.0.1", () => {
    console.info("GitFinity API listening on http://127.0.0.1:" + config.port);
  });
  const stop = () => server.close(() => { void db.$disconnect(); });
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
}

try { main(); }
catch {
  console.error("API startup failed. Check apps/api/.env.local and the development branch.");
  process.exitCode = 1;
}
