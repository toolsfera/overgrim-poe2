import { describe, expect, it } from "vitest";
import { loadFurthestAreas, saveFurthestAreas } from "./campaign-furthest";

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key) => map.get(key) ?? null,
    key: (i) => [...map.keys()][i] ?? null,
    removeItem: (key) => {
      map.delete(key);
    },
    setItem: (key, text) => {
      map.set(key, text);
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
    const key = "overgrim:campaign-furthest";
    expect(
      loadFurthestAreas(memoryStorage({ [key]: '{"Ana":1,"B":"g1_1"}' })),
    ).toEqual({ B: "g1_1" });
    expect(loadFurthestAreas(memoryStorage({ [key]: "[" }))).toEqual({});
    expect(loadFurthestAreas(undefined)).toEqual({});
  });
});
