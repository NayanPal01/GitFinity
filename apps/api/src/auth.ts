import { createHash, randomBytes } from "node:crypto";
import { Router, type Request } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import type { GitHub } from "./github.js";
import type { Sessions } from "./sessions.js";

const random = () => randomBytes(32).toString("base64url");
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const ttl = 10 * 60 * 1000;
const sessionName = "gf_session";
const flowName = "gf_signin";
// The only supported configuration is HTTP on loopback. HTTPS hosts require Secure cookies.
const cookie = { httpOnly: true, sameSite: "lax", path: "/api/v1" } as const;
const flowCookie = { ...cookie, path: "/api/v1/auth/github/callback" };
const handleInput = z.object({
  handle: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9_-]{2,31}$/),
}).strict();

function readCookie(req: Request, name: string) {
  const values = req.headers.cookie?.split(";").map(s => s.trim()).filter(s => s.startsWith(name + "="));
  if (values?.length !== 1) return null;
  const value = values[0].slice(name.length + 1);
  return /^[\w-]{43}$/.test(value) ? value : null;
}

export function sessionHash(req: Request) {
  const raw = readCookie(req, sessionName);
  return raw ? digest(raw) : null;
}

export interface Auth { github: GitHub; sessions: Sessions }

export function authRouter(origin: string, { github, sessions }: Auth) {
  const router = Router();
  // Short-lived, single-use OAuth challenges. Only the current local process handles callbacks.
  const pending = new Map<string, { state: string; verifier: string; expires: number }>();
  const startLimit = rateLimit({ windowMs: 60_000, limit: 10, standardHeaders: "draft-8",
    legacyHeaders: false, message: { error: "rate_limited" } });

  router.use((req, res, next) => {
    if (req.method === "POST" && (req.get("Origin") !== origin || req.get("X-GitFinity") !== "1")) {
      res.status(403).json({ error: "csrf_denied" });
      return;
    }
    next();
  });

  router.post("/github", startLimit, (_req, res) => {
    for (const [key, attempt] of pending) if (attempt.expires <= Date.now()) pending.delete(key);
    const key = random();
    const verifier = random();
    const state = random();
    pending.set(key, { state, verifier, expires: Date.now() + ttl });
    res.cookie(flowName, key, { ...flowCookie, maxAge: ttl });
    res.json({ url: github.authorize(state, verifier) });
  });

  router.get("/github/callback", async (req, res) => {
    const fail = (reason: string) => res.redirect(303, origin + "/?auth=" + reason);
    const key = readCookie(req, flowName);
    const attempt = key && pending.get(key);
    if (!key || !attempt || attempt.expires <= Date.now() || attempt.state !== req.query.state) {
      return fail("expired");
    }
    pending.delete(key);
    res.clearCookie(flowName, flowCookie);
    const { code, error } = req.query;
    if (error === "access_denied") return fail("cancelled");
    if (error || typeof code !== "string" || !code || code.length > 512) return fail("failed");
    try {
      const identity = await github.identify(code, attempt.verifier);
      const token = random();
      await sessions.start(identity, digest(token), sessionHash(req));
      res.cookie(sessionName, token, { ...cookie, maxAge: 7 * 24 * 60 * 60 * 1000 });
      return res.redirect(303, origin + "/");
    } catch {
      // Provider and driver errors may include tokens or SQL parameters.
      return fail("failed");
    }
  });

  router.get("/session", async (req, res) => {
    const hash = sessionHash(req);
    const user = hash ? await sessions.read(hash) : null;
    if (hash && !user) res.clearCookie(sessionName, cookie);
    res.json({ user });
  });

  router.post("/handle", async (req, res) => {
    const hash = sessionHash(req);
    if (!hash) return res.status(401).json({ error: "expired" });
    const input = handleInput.safeParse(req.body);
    if (!input.success) return res.status(422).json({ error: "invalid_handle" });
    const status = await sessions.claim(hash, input.data.handle);
    if (status === "created") return res.status(201).json({ handle: input.data.handle });
    return res.status(status === "expired" ? 401 : 409).json({ error: status });
  });

  router.post("/logout", async (req, res) => {
    const hash = sessionHash(req);
    if (hash) await sessions.revoke(hash);
    res.clearCookie(sessionName, cookie);
    res.clearCookie(flowName, flowCookie);
    res.sendStatus(204);
  });
  return router;
}
