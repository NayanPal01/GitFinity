import { test, expect } from "vitest";
import { decodeAvatar, initial, shuffle } from "./avatar";

test("only restores approved indices and fields", () => {
  expect(decodeAvatar(JSON.stringify({ ...initial, extra: "ignored" }))).toEqual(initial);
  for (const value of [null, "null", "[", "{}", JSON.stringify({...initial, style: 4}),
    JSON.stringify({...initial, hair: -1}), JSON.stringify({...initial, skin: 1.5}),
    JSON.stringify({...initial, hoodie: "0"})]) expect(decodeAvatar(value)).toBeNull();
});

test("random looks can be restored", () => {
  const next = shuffle();
  expect(decodeAvatar(JSON.stringify(next))).toEqual(next);
});
