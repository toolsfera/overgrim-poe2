import { expect, it } from "vitest";
import { loadSidePinned, saveSidePinned } from "./side-pinned";

it("lembra se a coluna lateral fica aberta", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
  expect(loadSidePinned(storage)).toBe(false);
  saveSidePinned(true, storage);
  expect([...values.keys()]).toEqual(["overgrim:side-pinned"]);
  expect(loadSidePinned(storage)).toBe(true);
  saveSidePinned(false, storage);
  expect(loadSidePinned(storage)).toBe(false);
});
