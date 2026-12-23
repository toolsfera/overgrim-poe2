import { describe, expect, it } from "vitest";
import { loadTakenRewards, saveTakenRewards } from "./campaign-progress";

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

describe("recompensas pegas guardadas", () => {
  it("guarda e lê por personagem", () => {
    const storage = memoryStorage();
    saveTakenRewards({ Ana: ["G1_2:Beira"] }, storage);
    expect(loadTakenRewards(storage)).toEqual({ Ana: ["G1_2:Beira"] });
  });

  it("ignora o que não tem o formato certo", () => {
    expect(
      loadTakenRewards(
        memoryStorage({ "poe2-addon:campaign-taken": '{"Ana":[1,"x"],"B":3}' }),
      ),
    ).toEqual({ Ana: ["x"] });
    expect(
      loadTakenRewards(memoryStorage({ "poe2-addon:campaign-taken": "{" })),
    ).toEqual({});
    expect(loadTakenRewards(undefined)).toEqual({});
  });
});
