import { describe, expect, it } from "vitest";
import { loadFurthestAreas, saveFurthestAreas } from "./campaign-furthest";

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k) => map.get(k) ?? null,
    key: (i) => [...map.keys()][i] ?? null,
    removeItem: (k) => {
      map.delete(k);
    },
    setItem: (k, v) => {
      map.set(k, v);
    },
  };
}

describe("área mais adiantada guardada", () => {
  it("guarda e lê por personagem", () => {
    const storage = memoryStorage();
    saveFurthestAreas({ Ana: "g2_3a" }, storage);
    expect(loadFurthestAreas(storage)).toEqual({ Ana: "g2_3a" });
  });

  it("ignora o que não tem o formato certo", () => {
    const key = "poe2-addon:campaign-furthest";
    expect(
      loadFurthestAreas(memoryStorage({ [key]: '{"Ana":1,"B":"g1_1"}' })),
    ).toEqual({ B: "g1_1" });
    expect(loadFurthestAreas(memoryStorage({ [key]: "[" }))).toEqual({});
    expect(loadFurthestAreas(undefined)).toEqual({});
  });
});
