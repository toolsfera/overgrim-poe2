import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { EngineSkill } from "@ipc/ext/pob-engine";
import { parseModTierData, type TierMod } from "../crafting/mod-tiers";
import { parseGems, type Gem } from "../reference/gems";
import {
  damageAdded,
  gainCaution,
  isWeakGain,
  middleValue,
  modProbes,
  modReport,
  sortSkills,
  supportReport,
  usableTier,
  weakestSlot,
} from "./impact";

const mod = (over: Partial<TierMod>): TierMod => ({
  id: "Strength1",
  gen: "suffix",
  group: "Strength",
  level: 1,
  stats: [{ hash: 1 }],
  text: "+(5-8) to Strength",
  weightKey: ["ring", "amulet", "default"],
  weightVal: [1, 1, 0],
  ...over,
});
const bases = {
  "Ruby Ring": { type: "Ring", tags: ["ring", "default"] },
  "Gold Amulet": { type: "Amulet", tags: ["amulet", "default"] },
  "Life Flask": { type: "Flask", tags: ["flask", "default"] },
};

describe("mods para medir", () => {
  it("o PoB recebe o meio da faixa", () => {
    expect(middleValue("+(5-8) to Strength")).toBe("+6.5 to Strength");
    expect(middleValue("Adds (1-2) to (3-5) Damage")).toBe(
      "Adds 1.5 to 4 Damage",
    );
    expect(middleValue("+1 to Level")).toBe("+1 to Level");
  });

  it("uma linha por família, no melhor tier que cabe no nível", () => {
    const mods = [
      mod({}),
      mod({ id: "Strength2", level: 20, text: "+(9-12) to Strength" }),
      mod({ id: "Strength3", level: 60, text: "+(20-30) to Strength" }),
    ];
    expect(modProbes({ bases, mods }, 30)).toEqual([
      {
        key: "1",
        text: "+(9-12) to Strength",
        lines: ["+10.5 to Strength"],
        types: ["Amulet", "Ring"],
      },
    ]);
  });

  it("o tier que só sai numa peça não esconde o que sai em todas", () => {
    const only = { weightKey: ["amulet", "default"], weightVal: [1, 0] };
    const [probe] = modProbes(
      {
        bases,
        mods: [mod({}), mod({ id: "S9", level: 9, text: "+9", ...only })],
      },
      30,
    );
    expect(probe.text).toBe("+(5-8) to Strength");
  });

  it("mod local, de frasco ou que não sai em nada fica de fora", () => {
    const mods = [
      mod({ id: "LocalAddedPhysicalDamage1" }),
      mod({ stats: [{ hash: 2 }], weightKey: ["flask"], weightVal: [1] }),
      mod({ stats: [{ hash: 3 }], weightKey: ["berserking"], weightVal: [1] }),
    ];
    expect(modProbes({ bases, mods }, 99)).toEqual([]);
  });

  it("os dados de verdade cabem num pedido só", () => {
    const data = parseModTierData(
      readFileSync("public/ext-data/crafting/mod-tiers.json", "utf8"),
    )._unsafeUnwrap();
    const probes = modProbes(data, 100);
    expect(probes.length).toBeGreaterThan(80);
    expect(probes.length).toBeLessThan(600);
    expect(
      probes.every((probe) => probe.lines.every((line) => !/\(\d/.test(line))),
    ).toBe(true);
  });
});

describe("leitura dos mods", () => {
  const probe = (key: string) => ({ key, text: key, lines: [key], types: [] });
  it("separa dano, vida efetiva, nada e o que o PoB não lê", () => {
    const report = modReport(["a", "b", "c", "d", "e"].map(probe), [
      { damage: 5, life: 0 },
      { damage: 9, life: 2 },
      { damage: 0.01, life: 0 },
      false,
      { damage: -3, life: 0 },
    ]);
    expect(report.damage.map((row) => row.key)).toEqual(["b", "a", "e"]);
    expect(report.life.map((row) => row.key)).toEqual(["b"]);
    expect(report.nothing.map((row) => row.key)).toEqual(["c"]);
    expect(report.unread).toBe(1);
  });
});

describe("habilidades e reforços", () => {
  const skill = (over: Partial<EngineSkill>): EngineSkill => ({
    index: 1,
    name: "x",
    damage: 0,
    owner: "you",
    supports: [],
    ...over,
  });

  it("dano primeiro, depois quem ajuda a principal", () => {
    const list = [
      skill({ name: "nada" }),
      skill({ name: "oferenda", helps: { index: 4, gain: 20 } }),
      skill({ name: "fraca", damage: 10 }),
      skill({ name: "forte", damage: 90 }),
    ];
    expect(sortSkills(list).map((skill) => skill.name)).toEqual([
      "forte",
      "fraca",
      "oferenda",
      "nada",
    ]);
  });

  it("sai primeiro o reforço que menos rende", () => {
    const supports = [
      { slot: 2, name: "a", gain: 40 },
      { slot: 3, name: "b", gain: 0 },
    ];
    expect(weakestSlot(skill({ supports }))).toBe(3);
    expect(weakestSlot(skill({}))).toBeUndefined();
  });

  const gems = new Map(
    parseGems(readFileSync("public/ext-data/reference/gems.json", "utf8"))
      ._unsafeUnwrap()
      .map((gem): [string, Gem] => [gem.name, gem]),
  );

  it("o nível da lista é o maior que a pessoa já usa", () => {
    expect(usableTier(gems, ["Brutality II", "Unearth", "?"])).toBe(2);
    expect(usableTier(gems, [])).toBe(1);
  });

  it("esconde o que está acima do nível ou não sai de gema bruta, e conta quantos", () => {
    const options = [
      { name: "Brutality II", gain: 40 },
      { name: "Last Gasp", gain: 0 },
      { name: "Meat Shield II", gain: 90 },
      { name: "Uhtred's Augury", gain: 70, lineage: true },
      { name: "Magnified Area I", gain: -5 },
      { name: "Gema que não existe", gain: 99 },
    ];
    const filter = {
      maxTier: 2,
      uncuttable: false,
      guide: new Set(["Last Gasp"]),
    };
    const report = supportReport(options, gems, filter);
    // O do guia entra na lista principal mesmo sem mudar o dano.
    expect(report.better).toEqual([
      { name: "Brutality II", gain: 40, tier: 2, inGuide: false },
      { name: "Last Gasp", gain: 0, tier: 1, inGuide: true },
    ]);
    expect(report.same).toEqual([]);
    expect([report.worse, report.above, report.uncuttable]).toEqual([1, 1, 1]);
    const all = supportReport(options, gems, {
      ...filter,
      maxTier: 5,
      uncuttable: true,
    });
    expect(all.better.map((row) => row.gain)).toEqual([90, 70, 40, 0]);
  });

  it("o reforço do guia aparece mesmo acima do nível de gema", () => {
    const report = supportReport([{ name: "Meat Shield II", gain: -3 }], gems, {
      maxTier: 1,
      uncuttable: false,
      guide: new Set(["Meat Shield II"]),
    });
    expect(report.better.map((row) => row.name)).toEqual(["Meat Shield II"]);
    expect([report.above, report.worse]).toEqual([0, 0]);
  });
});

describe("o que a porcentagem não conta", () => {
  const skill = (
    index: number,
    damage: number,
    supports: EngineSkill["supports"] = [],
  ): EngineSkill => ({
    index,
    name: `Skill ${index}`,
    damage,
    owner: "minion",
    supports,
  });
  // Da build do dono: guerreiros com Bucha de Canhão, ao lado dos Espíritos Furiosos.
  const guards = [{ slot: 3, name: "Meat Shield II", gain: -43 }];
  const warriors = skill(1, 56.26, guards);
  const spirits = skill(3, 483.2);

  it("avisa da habilidade fraca e do reforço que protege", () => {
    const caution = gainCaution(warriors, [warriors, spirits], 3);
    expect(caution.stronger?.index).toBe(3);
    expect(caution.guards).toBe("Meat Shield II");
    expect(damageAdded(warriors, 221)).toBe(124);
  });

  it("na troca, compara com a régua da mais forte", () => {
    // +221% de 56 são 124: 26% de uma que faz 483.
    expect(isWeakGain({ damage: 221, share: 26, own: true })).toBe(true);
    expect(isWeakGain({ damage: 30, share: 30, own: true })).toBe(false);
    expect(isWeakGain({ damage: -40, share: -5, own: true })).toBe(true);
    // Sem dano próprio, a conta já é a da mais forte; e zero não diz nada.
    expect(isWeakGain({ damage: 4, share: 4, own: false })).toBe(false);
    expect(isWeakGain({ damage: 0, share: 0, own: true })).toBe(false);
  });

  it("não avisa à toa", () => {
    expect(gainCaution(spirits, [warriors, spirits], 0)).toEqual({
      stronger: undefined,
      guards: undefined,
    });
    // Pondo a mais, ninguém sai.
    expect(gainCaution(warriors, [warriors], 0).guards).toBeUndefined();
  });
});
