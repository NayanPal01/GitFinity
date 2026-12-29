import express, { type ErrorRequestHandler } from "express";
import { randomUUID } from "node:crypto";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { authRouter, type Auth } from "./auth.js";
import { profileRouter, type profiles } from "./profiles.js";

interface Options {
  origin: string;
  ready: () => Promise<void>;
  limit?: number;
  auth?: Auth;
  profileStore?: ReturnType<typeof profiles>;
}

export function createApp({ origin, ready, limit = 60, auth, profileStore }: Options) {
  const app = express();
  app.disable("x-powered-by");
  app.disable("etag");
  app.set("trust proxy", false);
  app.use(helmet());
  app.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    res.set("X-Request-ID", randomUUID());
    next();
  });
  app.use(rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "rate_limited" },
  }));
  app.use((req, res, next) => {
    const source = req.get("Origin");
    if (source !== undefined && source !== origin) {
      res.status(403).json({ error: "origin_denied" });
      return;
    }
    next();
  });
  app.use(cors({ origin, methods: ["GET", "HEAD"], allowedHeaders: ["Content-Type"] }));
  app.use(express.json({ limit: "16kb", inflate: false }));
  if (auth) app.use("/api/v1/auth", authRouter(origin, auth));
  if (profileStore) app.use("/api/v1", profileRouter(origin, profileStore));
  app.get("/api/v1/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Share concurrent probes and bound retries during a database outage.
  let probe: Promise<boolean> | undefined;
  let expires = 0;
  app.get("/api/v1/ready", async (_req, res) => {
    if (!probe || Date.now() >= expires) {
      expires = Infinity;
      probe = Promise.resolve().then(ready).then(() => true, () => false)
        .finally(() => { expires = Date.now() + 5000; });
    }
    if (await probe) res.json({ status: "ready" });
    else res.status(503).json({ status: "unavailable" });
  });
  app.use((_req, res) => { res.status(404).json({ error: "not_found" }); });
  const handleError: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.status === 413) res.status(413).json({ error: "body_too_large" });
    else if (error.status === 415) res.status(415).json({ error: "unsupported_encoding" });
    else if (error.status === 400) res.status(400).json({ error: "invalid_request" });
    else {
      console.error(JSON.stringify({ event: "request_failed", requestId: res.get("X-Request-ID") }));
      res.status(500).json({ error: "internal_error" });
    }
  };
  app.use(handleError);
  return app;
}
