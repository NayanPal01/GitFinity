import { expect, it } from "vitest";
import { parseConfig } from "./config.js";
import { databaseUrl, target } from "./target.js";

const pooled = `postgresql://${target.role}:test@${target.endpoint}-pooler.example.neon.tech/dev?sslmode=require`;
const values = { NEON_BRANCH_ID: target.branch, DATABASE_URL: pooled };

it("requires verified TLS and a dedicated pooled runtime role", () => {
  expect(parseConfig(values).database).toContain("sslmode=verify-full");
  for (const url of [pooled.replace("-pooler", ""), pooled.replace(target.role, "owner"),
    pooled.replace("require", "disable"), pooled + "&host=other", "invalid"]) {
    expect(() => parseConfig({ ...values, DATABASE_URL: url })).toThrow(/development/);
  }
});

it("rejects wrong branches, invalid ports and untrusted origins", () => {
  for (const override of [{ NEON_BRANCH_ID: "production" }, { PORT: "0" }, { FRONTEND_URL: "*" }]) {
    expect(() => parseConfig({ ...values, ...override })).toThrow();
  }
});

it("blocks pooled and mismatched migration targets", () => {
  const direct = pooled.replace("-pooler", "");
  expect(databaseUrl(direct, target.branch, false)).toContain("verify-full");
  expect(() => databaseUrl(pooled, target.branch, false)).toThrow();
  expect(() => databaseUrl(direct.replace(target.endpoint, "ep-other"), target.branch, false)).toThrow();
  expect(() => databaseUrl(direct, "production", false)).toThrow();
});
