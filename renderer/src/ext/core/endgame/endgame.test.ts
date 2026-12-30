import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parsePassiveTree } from "../build-plan/passive-tree";
import { ascendancyReport } from "./ascendancy";
import { parseEndgame, parseMechanics, textParts } from "./endgame";
import { bossMark, isEndgameArea, objectiveState } from "./progress";

const read = (file: string) => readFileSync(`public/${file}`, "utf8");
const endgame = parseEndgame(
  read("ext-data/endgame/endgame.json"),
)._unsafeUnwrap();
const { mechanics } = parseMechanics(
  read("ext-data/endgame/mechanics.json"),
)._unsafeUnwrap();
const raw = [
  read("ext-data/endgame/endgame.json"),
  read("ext-data/endgame/mechanics.json"),
].join("\n");

const names = (text: string) =>
  new Set(
    read("data/en/items.ndjson")
      .split("\n")
      .filter((line) => line.includes(`"namespace": "${text}"`))
      .map((line) => (JSON.parse(line) as { refName?: string }).refName),
  );

describe("dados do fim de jogo", () => {
  it("todo item citado existe no jogo", () => {
    const items = names("ITEM");
    const cited = [
      ...endgame.objectives.flatMap((objective) => objective.items),
      ...endgame.bosses.flatMap((boss) => boss.keys.map((key) => key.item)),
      ...endgame.trials.flatMap((t) => t.ways.map((way) => way.key)),
      ...endgame.tips.flatMap((t) => t.item ?? []),
      ...mechanics.flatMap((mechanic) => [
        ...mechanic.rewards.flatMap((reward) => reward.items),
        ...mechanic.more.flatMap((entry) => entry.item ?? []),
        ...(mechanic.tablet ? [mechanic.tablet] : []),
      ]),
      ...[...raw.matchAll(/\[\[([^\]]+)\]\]/g)].map(([, name]) => name),
    ];
    expect(cited.filter((name) => !items.has(name))).toEqual([]);
    const uniques = names("UNIQUE");
    expect(
      endgame.bosses
        .flatMap((boss) => boss.uniques)
        .filter((text) => !uniques.has(text)),
    ).toEqual([]);
  });

  it("chefe, mecânica e arte apontam para o que existe", () => {
    const bosses = new Set(endgame.bosses.map((boss) => boss.id));
    const kinds = new Set(mechanics.map((mechanic) => mechanic.id));

    for (const { boss, mechanic } of endgame.objectives) {
      if (boss) {
        expect(bosses).toContain(boss);
      }

      if (mechanic) {
        expect(kinds).toContain(mechanic);
      }
    }

    for (const { mechanic } of endgame.bosses) {
      if (mechanic) {
        expect(kinds).toContain(mechanic);
      }
    }

    for (const { boss } of mechanics) {
      if (boss) {
        expect(bosses).toContain(boss);
      }
    }

    const art = [
      ...endgame.objectives.map((objective) => objective.art),
      ...bosses,
      ...kinds,
      ...mechanics.flatMap((mechanic) =>
        mechanic.more.flatMap((entry) => entry.art ?? []),
      ),
      ...endgame.tips.flatMap((t) => t.art ?? []),
    ];
    expect(
      art.filter(
        (text) => !existsSync(`public/images/ext/endgame/${text}.webp`),
      ),
    ).toEqual([]);
  });

  it("toda área acompanhada é uma área de fim de jogo", () => {
    const areas = [
      ...endgame.objectives.flatMap((objective) => objective.seen),
      ...endgame.bosses.flatMap((boss) => boss.areas),
    ];
    expect(areas.filter((area) => !isEndgameArea(area))).toEqual([]);
    expect(isEndgameArea("g3_town")).toBe(false);
  });

  it("não usa rolar em português", () => {
    expect(raw).not.toMatch(/\brola(r|m|gem|gens)?\b/i);
  });

  it("acusa texto sem português", () => {
    const broken = raw.slice(0, raw.indexOf("\n{", 5)).replace(/"pt"/, '"xx"');
    expect(parseEndgame(broken).isErr()).toBe(true);
  });
});

describe("progresso", () => {
  const tower = endgame.objectives.find(
    (objective) => objective.id === "tower",
  )!;
  const monolith = endgame.objectives.find(
    (objective) => objective.id === "monolith",
  )!;
  it("visitar não é terminar", () => {
    const marks = { done: [], visited: ["mapprecursortowerdesert"] };
    expect(objectiveState(tower, marks)).toBe("seen");
    expect(objectiveState(tower, { ...marks, done: ["tower"] })).toBe("done");
    expect(objectiveState(monolith, marks)).toBe("open");
  });
  it("vencer o chefe do caminho fecha o objetivo dele", () => {
    const marks = { done: [bossMark("arbiter-ash")], visited: [] };
    expect(objectiveState(monolith, marks)).toBe("done");
  });
});

describe("ascendência", () => {
  const tree = parsePassiveTree(
    read("ext-data/reference/passives.json"),
  )._unsafeUnwrap();
  const hash = (id: string) => tree.byId.get(id)!.hash;
  const build = [
    "AscendancyWitch3Start_",
    "AscendancyWitch3Small1",
    "AscendancyWitch3Notable9",
    "AscendancyWitch3Small2",
    "AscendancyWitch3Notable2",
  ].map(hash);

  it("o início não custa ponto e os da árvore comum não contam", () => {
    const report = ascendancyReport(tree, [...build, hash("auras33")]);
    expect(report.used).toBe(4);
    expect(report.missing).toBe(4);
    expect(report.taken.map((node) => node.name).sort()).toEqual([
      "Incessant Cacophony",
      "Rupture the Soul",
    ]);
  });
  it("mostra só as notáveis do guia que faltam", () => {
    const plan = {
      passives: [
        "AscendancyWitch3Notable9",
        "AscendancyWitch3Small8",
        "AscendancyWitch3Notable7",
        "auras33",
      ].map((nodeId) => ({ nodeId, levels: { min: 1, max: 100 } })),
    };
    expect(
      ascendancyReport(tree, build, plan).guideMissing.map((node) => node.name),
    ).toEqual(["Price of Power"]);
  });
});

describe("textParts", () => {
  it("separa destaque e item", () => {
    expect(textParts("Vá a *Caer Tarth* com [[Origin Core]].")).toEqual([
      { kind: "text", text: "Vá a " },
      { kind: "strong", text: "Caer Tarth" },
      { kind: "text", text: " com " },
      { kind: "item", text: "Origin Core" },
      { kind: "text", text: "." },
    ]);
  });
});
