import { describe, expect, it } from "vitest";
import { fitTabs } from "./dock-tabs";

let next = 0;
const group = (n: number) =>
  Array.from({ length: n }, () => ({ wmId: ++next }));
/** As janelas do menu completo: build, crafting, mercado, busca, campanha, fim de jogo e ferramentas. */
const full = [5, 3, 2, 2, 2, 4, 1].map(group);
const shown = (width: number, active: number | null = null) =>
  fitTabs(full, width, active);
const count = (groups: Array<{ face: unknown[]; rest: unknown[] }>) =>
  groups.reduce((n, g) => n + g.face.length, 0);

describe("abas do painel numa linha", () => {
  it("poucas abas mostram todos os nomes", () => {
    expect(fitTabs([group(2), group(1)], 60, null).named).toBe("all");
  });

  it("sem espaço, primeiro sai o nome da ativa e nenhuma aba some", () => {
    expect(shown(90).named).toBe("active");
    const tight = shown(72);
    expect(tight.named).toBe("none");
    expect(count(tight.groups)).toBe(19);
  });

  it("mais estreito, sobra uma parte de cada grupo para o mouse", () => {
    const { groups, wraps } = shown(45);
    expect(wraps).toBe(false);
    expect(count(groups)).toBeLessThan(19);
    expect(groups.every((g) => g.face.length > 0)).toBe(true);
    const all = groups.flatMap((g) => [...g.face, ...g.rest]);
    expect(new Set(all).size).toBe(19);
  });

  it("a ativa está sempre à vista", () => {
    for (const { wmId } of full.flat()) {
      expect(
        shown(40, wmId).groups.some((g) =>
          g.face.some((tab) => tab.wmId === wmId),
        ),
      ).toBe(true);
    }
  });
});
