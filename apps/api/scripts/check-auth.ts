import assert from "node:assert/strict";
import { randomBytes, randomInt } from "node:crypto";
import { loadConfig } from "../src/config.js";
import { createDatabase } from "../src/database.js";
import { sessions } from "../src/sessions.js";
import { profiles } from "../src/profiles.js";

const hash = () => randomBytes(32).toString("hex");
const rollback = new Error("rollback test transaction");
const db = createDatabase(loadConfig().database);
try {
  await db.$transaction(async tx => {
    const store = sessions(tx);
    const id = randomInt(1_000_000_000_000, 2_000_000_000_000);
    const first = hash(), second = hash(), other = hash();
    const name = "test_" + first.slice(0, 12);
    await store.start({ id, login: "example" }, first, null);
    assert.deepEqual(await store.read(first), { login: "example", handle: null });
    assert.equal(await store.claim(first, name), "created");
    assert.equal(await store.claim(first, name + "x"), "already_set");
    await store.start({ id, login: "renamed" }, second, first);
    assert.equal(await store.read(first), null);
    assert.deepEqual(await store.read(second), { login: "renamed", handle: name });
    await store.start({ id: id + 1, login: "someone" }, other, null);
    assert.equal(await store.claim(other, name), "taken");
    assert.equal((await store.read(other))?.handle, null);
    assert.equal(await store.claim(other, name + "_2"), "created");
    const cards = profiles(tx);
    const owner = await cards.read(second, null);
    assert.equal(owner?.isPublic, false);
    assert.equal(await cards.read(null, name), null);
    const version = owner!.revision as string;
    const publish = { revision: version, changes: { isPublic: true } };
    assert.deepEqual(await cards.update(other, publish), { error: "conflict" });
    const avatar = { style: 2, skin: 0, hair: 5, hoodie: 4 };
    const saved = await cards.update(second, { revision: version, changes: { avatar } });
    assert.deepEqual(saved?.avatar, avatar);
    assert.deepEqual(await cards.update(second, publish), { error: "conflict" });
    const projects = [
      { title: "Studio", description: "Pixel editor", repository: "https://example.org/code", demo: "" },
      { title: "Atlas", description: "A map", repository: "", demo: "https://example.org/map" },
    ];
    const add = { revision: saved!.revision as string, changes: { projects } };
    assert.deepEqual(await cards.update(other, add), { error: "conflict" });
    const showcase = await cards.update(second, add);
    assert.deepEqual(showcase?.projects, projects);
    assert.deepEqual((await cards.read(other, null))?.projects, []);
    assert.equal(await cards.read(null, name), null);
    const visible = await cards.update(second, { ...publish, revision: showcase!.revision as string });
    const visitor = await cards.read(null, name);
    assert.deepEqual(visitor?.avatar, avatar);
    assert.deepEqual(visitor?.projects, projects);
    assert.equal(visitor?.github, null);
    for (const field of ["revision","isPublic","userId","login","githubId"]) assert.ok(!(field in visitor!));
    const updated = await cards.update(second, { revision: visible!.revision as string, changes: {
      displayName: "Dev", profession: "Builder", bio: "Hi", location: "", availability: "",
      skills: ["TypeScript","SQL"], website: "", linkedin: "", showGithub: true,
    } });
    assert.equal((await cards.read(null, name))?.github, "renamed");
    assert.deepEqual(updated?.skills, ["TypeScript","SQL"]);
    const swapped = await cards.update(second, { revision: updated!.revision as string,
      changes: { projects: [projects[1], projects[0]] } });
    assert.deepEqual((await cards.read(null, name))?.projects, [projects[1], projects[0]]);
    const removed = await cards.update(second, { revision: swapped!.revision as string,
      changes: { projects: [projects[0]] } });
    assert.deepEqual(removed?.projects, [projects[0]]);
    await cards.update(second, { revision: removed!.revision as string, changes: { isPublic: false } });
    assert.equal(await cards.read(null, name), null);
    assert.equal(await tx.session.count(), 0);
    assert.equal(await tx.githubAccount.count(), 0);
    assert.equal(await tx.profile.count(), 0);
    assert.equal(await tx.profileProject.count(), 0);
    await store.revoke(second);
    assert.equal(await cards.read(second, null), null);
    assert.equal(await cards.update(second, publish), null);
    assert.equal(await store.read(second), null);
    assert.equal(await store.claim(second, name), "expired");
    throw rollback;
  }, { timeout: 30000 });
} catch (error) {
  if (error === rollback) console.log("Identity, profile privacy, cross-account isolation and session checks passed. Rolled back.");
  else {
    console.error("Authentication database check failed.", (error as {code?: string}).code ?? "check assertions");
    process.exitCode = 1;
  }
} finally {
  await db.$disconnect();
}
