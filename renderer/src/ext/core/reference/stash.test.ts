import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { layoutCost, parseStash, stashAdvice } from "./stash";

const data = parseStash(
  readFileSync("public/ext-data/reference/stash.json", "utf8"),
)._unsafeUnwrap();
const style = (id: string) => data.styles.find((style) => style.id === id)!;
const layout = (id: string) => data.layouts.find((layout) => layout.id === id)!;

describe("guia do baú", () => {
  it("toda aba citada existe, e cada uma aparece uma vez", () => {
    const ids = data.tabs.map((tab) => tab.id);
    expect(new Set(ids).size).toBe(ids.length);
    const cited = [
      ...data.styles.flatMap((style) => [...style.buy, ...style.skip]),
      ...data.layouts.flatMap((layout) =>
        layout.tabs.flatMap((tab) => tab.tab ?? []),
      ),
    ];
    expect(cited.filter((id) => !ids.includes(id))).toEqual([]);

    for (const { tabs } of data.layouts) {
      for (const tab of tabs) {
        expect(!!tab.tab).toBe(!tab.name);
      }
    }
  });

  it("diz a próxima aba pulando o que a pessoa já tem", () => {
    const ask = (owned: string[]) => {
      const { next, then } = stashAdvice(data.tabs, style("trade"), owned);
      return [next?.id, then.map((tab) => tab.id)];
    };
    expect(ask([])).toEqual(["currency", ["merchant"]]);
    expect(ask(["currency"])).toEqual(["merchant", []]);
    expect(ask(["merchant", "currency"])).toEqual([undefined, []]);
  });

  it("soma os pontos da organização e o que falta", () => {
    expect(layoutCost(data.tabs, layout("free"), [])).toEqual({
      total: 0,
      missing: 0,
    });
    expect(layoutCost(data.tabs, layout("three"), ["currency"])).toEqual({
      total: 265,
      missing: 190,
    });
    expect(layoutCost(data.tabs, layout("maps"), []).total).toBe(540);
  });
});
