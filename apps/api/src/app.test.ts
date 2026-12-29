import { expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "./app.js";

const origin = "http://127.0.0.1:5173";
const health = "/api/v1/health";
const readyPath = "/api/v1/ready";

it("reports liveness without contacting Neon and limits browser capabilities", async () => {
  const ready = vi.fn();
  const response = await request(createApp({ origin, ready })).get(health).set("Origin", origin)
    .expect(200, { status: "ok" }).expect("Access-Control-Allow-Origin", origin)
    .expect("Cache-Control", "no-store").expect("X-Content-Type-Options", "nosniff");
  expect(response.headers["x-powered-by"]).toBeUndefined();
  expect(response.headers["content-security-policy"]).toBeDefined();
  expect(ready).not.toHaveBeenCalled();
});

it("coalesces checks and returns an opaque response on database failure", async () => {
  const ready = vi.fn().mockRejectedValue(new Error("sensitive credentials"));
  const app = createApp({ origin, ready });
  await Promise.all([1, 2].map(() =>
    request(app).get(readyPath).expect(503, { status: "unavailable" })));
  expect(ready).toHaveBeenCalledTimes(1);
});

it("limits requests even if a client forges proxy headers", async () => {
  const app = createApp({ origin, ready: vi.fn(), limit: 1 });
  await request(app).get(health).expect(200);
  await request(app).get(health).set("X-Forwarded-For", "192.0.2.1")
    .expect(429, { error: "rate_limited" }).expect("Retry-After", /\d+/);
});

it("allows only the configured origin and read methods in preflights", async () => {
  const app = createApp({ origin, ready: vi.fn() });
  await request(app).options(health).set("Origin", origin)
    .expect(204).expect("Access-Control-Allow-Methods", "GET,HEAD");
  await request(app).get(health).set("Origin", "https://example.org").expect(403);
  await request(app).get(health).set("Origin", "null").expect(403);
});

it("does not expose user, admin or write routes", async () => {
  const app = createApp({ origin, ready: vi.fn() });
  await request(app).get("/api/v1/users").expect(404);
  await request(app).get("/api/v1/admin").expect(404);
  await request(app).post(health).expect(404);
});

it("rejects malformed and oversized input without reflecting it", async () => {
  const app = createApp({ origin, ready: vi.fn() });
  await request(app).post(health).type("json").send("{bad").expect(400, { error: "invalid_request" });
  await request(app).post(health).send({ data: "a".repeat(17000) }).expect(413);
});
