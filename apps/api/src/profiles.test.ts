import { expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "./app.js";

const origin = "http://127.0.0.1:5173";
const owner = "/api/v1/me/profile";
const headers = { Origin: origin, "X-GitFinity": "1", Cookie: "gf_session=" + "a".repeat(43) };
const revision = "72d52661-d517-4e1e-a57a-bf09a07eb0da";
const details = { displayName: "Ada", profession: "", location: "", availability: "", skills: ["SQL"],
  bio: "Hi", website: "https://example.com", linkedin: "", showGithub: false };

function setup() {
  const read = vi.fn().mockResolvedValue(null);
  const update = vi.fn().mockResolvedValue(null);
  const api = request(createApp({ origin, ready: vi.fn(), profileStore: { read, update } }));
  const save = (changes: object) => api.patch(owner).set(headers).send({ revision, changes });
  return { read, update, api, save };
}

it("never uses owner privileges on visitor requests and conceals private profiles", async () => {
  const { api, read } = setup();
  await api.get("/api/v1/users/ALICE").set(headers).expect(404, { error: "not_found" })
    .expect("Cache-Control", "no-store");
  expect(read).toHaveBeenCalledWith(null, "alice");
  await api.get(owner).expect(401);
  expect(read).toHaveBeenCalledTimes(1);
});

it("checks CSRF, active sessions and optimistic concurrency", async () => {
  const { api, update, save } = setup();
  await api.patch(owner).set("Origin", origin).expect(403);
  await api.patch(owner).set("X-GitFinity", "1").expect(403);
  await api.patch(owner).set(headers).set("Origin", "https://bad.example").expect(403);
  expect(update).not.toHaveBeenCalled();
  await save(details).expect(401);
  update.mockResolvedValueOnce({ error: "conflict" });
  await save({ isPublic: true }).expect(409);
  update.mockResolvedValueOnce({ handle: "ada" });
  await save(details).expect(200, { handle: "ada" });
});

it("rejects owner overrides, mixed publishing, invalid avatars, unsafe URLs and invalid skills", async () => {
  const { save, update } = setup();
  for (const changes of [
    { ...details, userId: "other" }, { ...details, isPublic: true },
    { ...details, website: "javascript:alert(1)" }, { ...details, website: "https://trusted.com@bad.com" },
    { ...details, linkedin: "https://linkedin.com.evil.com/in/ada" },
    { ...details, bio: "x".repeat(501) }, { ...details, skills: ["sql", "SQL"] },
    { avatar: { style: 4, hair: 0, skin: 0, hoodie: 0 } }, { isPublic: true, xp: 100 },
  ]) await save(changes).expect(422);
  expect(update).not.toHaveBeenCalled();
});

it("accepts up to three projects and rejects unsafe links and client ownership claims", async () => {
  const { save, update } = setup();
  const project = { title: "Editor", description: "A pixel editor", demo: "", repository: "https://example.org/code" };
  for (const changes of [{ title: "  " }, { description: "" }, { userId: "another" },
    { demo: "javascript:alert(1)" }, { repository: "https://trusted.com@bad.com" }, { verified: true }]) {
    await save({ projects: [{ ...project, ...changes }] }).expect(422);
  }
  await save({ projects: Array(4).fill(project) }).expect(422);
  await save({ projects: [], isPublic: true }).expect(422);
  expect(update).not.toHaveBeenCalled();
  update.mockResolvedValue({ projects: [project] });
  await save({ projects: [project] }).expect(200);
});
