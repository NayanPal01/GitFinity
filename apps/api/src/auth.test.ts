import { createHash } from "node:crypto";
import request from "supertest";
import { expect, it, vi } from "vitest";
import { createApp } from "./app.js";
import { github } from "./github.js";
import type { Sessions } from "./sessions.js";

const origin = "http://127.0.0.1:5173";
const base = "/api/v1/auth";
const callback = base + "/github/callback";
const headers = { Origin: origin, "X-GitFinity": "1" };

function setup() {
  const sessions: Sessions = {
    start: vi.fn(async () => {}),
    read: vi.fn(async () => ({ login: "octo", handle: null })),
    revoke: vi.fn(async () => {}),
    claim: vi.fn(async () => "created" as const),
  };
  const send = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ access_token: "private", refresh_token: "discard" }))
    .mockResolvedValueOnce(Response.json({ id: 123, login: "octo", email: "unused" }));
  const provider = github({ clientId: "test", clientSecret: "hidden", port: 3001 }, send);
  const app = createApp({ origin, ready: vi.fn(), auth: { github: provider, sessions } });
  const api = request(app);
  async function begin() {
    const res = await api.post(base + "/github").set(headers).expect(200);
    const url = new URL(res.body.url);
    const state = url.searchParams.get("state")!;
    const cookie = res.headers["set-cookie"][0].split(";")[0];
    return { url, state, cookie };
  }
  return { sessions, api, send, begin };
}

it("binds the callback to a browser, uses PKCE and exchanges the code only once", async () => {
  const { sessions, send, api, begin } = setup();
  const { url, state, cookie } = await begin();
  expect(url.origin).toBe("https://github.com");
  expect(url.searchParams.get("scope")).toBe("");
  expect(url.searchParams.get("redirect_uri")).toBe("http://127.0.0.1:3001" + callback);
  expect(url.searchParams.get("code_challenge_method")).toBe("S256");
  const exchange = () => api.get(callback).query({ state, code: "one" });
  await exchange().expect(303).expect("Location", origin + "/?auth=expired");
  await api.get(callback).query({ state: "wrong", code: "one" }).set("Cookie", cookie).expect("Location", origin + "/?auth=expired");
  expect(send).not.toHaveBeenCalled();
  const result = await exchange().set("Cookie", cookie).expect(303).expect("Location", origin + "/");
  const verifier = (send.mock.calls[0][1]?.body as URLSearchParams).get("code_verifier")!;
  expect(createHash("sha256").update(verifier).digest("base64url")).toBe(url.searchParams.get("code_challenge"));
  expect(send.mock.calls[1][1]?.headers).toMatchObject({ Authorization: "Bearer private" });
  expect(JSON.stringify(result.headers)).not.toContain("discard");
  const session = result.headers["set-cookie"][1];
  expect(session).toContain("HttpOnly");
  expect(session).toContain("SameSite=Lax");
  const raw = session.split(";")[0].split("=")[1];
  const hash = createHash("sha256").update(raw).digest("hex");
  expect(sessions.start).toHaveBeenCalledWith({ id: 123, login: "octo" }, hash, null);
  await exchange().set("Cookie", cookie).expect("Location", origin + "/?auth=expired");
  expect(send).toHaveBeenCalledTimes(2);
  const saved = session.split(";")[0];
  await api.get(base + "/session").set("Cookie", saved).expect({ user: { login: "octo", handle: null } });
  expect(sessions.read).toHaveBeenCalledWith(hash);
  await api.post(base + "/logout").set(headers).set("Cookie", saved).expect(204);
  expect(sessions.revoke).toHaveBeenCalledWith(hash);
});

it("fails closed on denial, provider errors and expired flows", async () => {
  const { begin, send, sessions, api } = setup();
  const denied = await begin();
  await api.get(callback).set("Cookie", denied.cookie).query({ state: denied.state, error: "access_denied" })
    .expect("Location", origin + "/?auth=cancelled");
  const expired = await begin();
  const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 601000);
  try {
    await api.get(callback).set("Cookie", expired.cookie).query({ state: expired.state, code: "one" })
      .expect("Location", origin + "/?auth=expired");
  } finally { clock.mockRestore(); }
  expect(send).not.toHaveBeenCalled();
  send.mockReset().mockResolvedValueOnce(Response.json({ error: "bad_verification_code" }));
  const bad = await begin();
  await api.get(callback).set("Cookie", bad.cookie).query({ state: bad.state, code: "two" })
    .expect("Location", origin + "/?auth=failed");
  expect(sessions.start).not.toHaveBeenCalled();
});

it("requires origin and custom header, then derives the owner from the session", async () => {
  const { api, sessions } = setup();
  const post = () => api.post(base + "/handle");
  await post().set("Origin", origin).expect(403);
  await post().set("X-GitFinity", "1").expect(403);
  await post().set(headers).set("Origin", "https://example.org").expect(403);
  await post().set(headers).send({ handle: "demo" }).expect(401);
  const claim = () => post().set(headers).set("Cookie", "gf_session=" + "a".repeat(43));
  await claim().send({ handle: "name", userId: "another" }).expect(422);
  await claim().send({ handle: "<script>" }).expect(422);
  await claim().send({ handle: "Hello_1" }).expect(201, { handle: "hello_1" });
  expect(sessions.claim).toHaveBeenCalledTimes(1);
  vi.mocked(sessions.claim).mockResolvedValue("taken");
  await claim().send({ handle: "taken" }).expect(409);
});

it("clears expired cookies and does not read the DB for anonymous visitors", async () => {
  const { api, sessions } = setup();
  await api.get(base + "/session").expect({ user: null });
  expect(sessions.read).not.toHaveBeenCalled();
  vi.mocked(sessions.read).mockResolvedValue(null);
  const res = await api.get(base + "/session").set("Cookie", "gf_session=" + "a".repeat(43)).expect({ user: null });
  expect(res.headers["set-cookie"][0]).toContain("1970");
});
