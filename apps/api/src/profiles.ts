import { Router } from "express";
import { z } from "zod";
import { sessionHash } from "./auth.js";
import type { PrismaClient } from "./generated/prisma/client.js";

const text = (limit: number) => z.string().trim().max(limit).refine(s => !/\p{Cc}/u.test(s));
const link = z.string().trim().max(500).refine(value => {
  if (!value) return true;
  if (!/^https:\/\//i.test(value) || /[\s\\]/.test(value) || !URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === "https:" && url.hostname.includes(".") && !url.username && !url.password;
});
const details = z.strictObject({
  displayName: text(64), profession: text(80), location: text(80),
  bio: z.string().trim().max(500).refine(s => !/\p{Cc}/u.test(s.replace(/[\n\r\t]/g, ""))),
  availability: z.enum(["", "Open to work", "Open to collaborate", "Open to mentoring", "Unavailable"]),
  skills: z.array(text(30).refine(s => !!s && !s.includes(","))).max(12)
    .refine(items => new Set(items.map(s => s.toLowerCase())).size === items.length),
  website: link,
  linkedin: link.refine(url => !url || /^https:\/\/(www\.)?linkedin\.com\/in\/[\w%-]+\/?$/i.test(url)),
  showGithub: z.boolean(),
});
const color = z.number().int().min(0).max(5);
const avatar = z.strictObject({ style: z.number().int().min(0).max(3), hair: color, skin: color, hoodie: color });
const projectLink = link.transform(value => value.replace(/^https:/i, "https:"));
const project = z.strictObject({
  title: text(60).refine(Boolean),
  description: z.string().trim().min(1).max(300).refine(s => !/\p{Cc}/u.test(s.replace(/[\n\r\t]/g, ""))),
  repository: projectLink, demo: projectLink,
});
const input = z.strictObject({
  revision: z.uuid(),
  changes: z.union([details, z.strictObject({ avatar }), z.strictObject({ isPublic: z.boolean() }),
    z.strictObject({ projects: z.array(project).max(3) })]),
});

type Result = Record<string, unknown> | null;
export function profiles(db: Pick<PrismaClient, "$queryRaw">) {
  return {
    async read(digest: string | null, handle: string | null) {
      const [row] = await db.$queryRaw<{ data: Result }[]>`
        SELECT gitfinity.read_profile(${digest}::text, ${handle}::text) AS data`;
      return row.data;
    },
    async update(digest: string, { revision, changes }: z.infer<typeof input>) {
      const [row] = await db.$queryRaw<{ data: Result }[]>`
        SELECT gitfinity.edit_profile(${digest}, ${revision}::uuid, ${JSON.stringify(changes)}::jsonb) AS data`;
      return row.data;
    },
  };
}

export function profileRouter(origin: string, store: ReturnType<typeof profiles>) {
  const router = Router();
  router.get("/users/:handle", async (req, res) => {
    const handle = req.params.handle.toLowerCase();
    const profile = /^[a-z0-9][a-z0-9_-]{2,31}$/.test(handle) ? await store.read(null, handle) : null;
    if (!profile) return res.status(404).json({ error: "not_found" });
    return res.json(profile);
  });
  router.get("/me/profile", async (req, res) => {
    const digest = sessionHash(req);
    const profile = digest ? await store.read(digest, null) : null;
    if (!profile) return res.status(401).json({ error: "unauthorized" });
    return res.json(profile);
  });
  router.patch("/me/profile", async (req, res) => {
    if (req.get("Origin") !== origin || req.get("X-GitFinity") !== "1") {
      return res.status(403).json({ error: "csrf_denied" });
    }
    const digest = sessionHash(req);
    if (!digest) return res.status(401).json({ error: "unauthorized" });
    const result = input.safeParse(req.body);
    if (!result.success) return res.status(422).json({ error: "invalid_profile" });
    const profile = await store.update(digest, result.data);
    if (!profile) return res.status(401).json({ error: "unauthorized" });
    if (profile.error === "conflict") return res.status(409).json(profile);
    return res.json(profile);
  });
  return router;
}
