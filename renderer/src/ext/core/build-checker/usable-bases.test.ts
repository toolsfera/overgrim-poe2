import { expect, it } from "vitest";
import type { BaseItem } from "../reference/bases";
import { usableBases } from "./usable-bases";

const base = (
  name: string,
  level: number,
  energyShield?: number,
  extra: Partial<BaseItem> = {},
) =>
  ({
    name,
    type: "Helmet",
    subType: "Energy Shield",
    level,
    str: 0,
    dex: 0,
    int: 0,
    stats: { energyShield },
    implicits: [],
    ...extra,
  }) as unknown as BaseItem;
const all = [
  base("Low", 1, 10),
  base("Mine", 20, 30),
  base("Good", 40, 60),
  base("Best", 45, 68),
  base("Later", 60, 90),
  base("Heavy", 40, 80, { subType: "Armour" }),
  base("Smart", 44, 70, { int: 200 }),
];
const character = { level: 47, stats: { intelligence: 100 } };

it("traz as que ganham da minha e já dá para vestir, com a diferença", () => {
  const list = usableBases({ current: all[1] }, all, character);
  expect(list.map((base) => [base.base.name, base.gain])).toEqual([
    ["Best", 38],
    ["Good", 30],
  ]);
  expect(usableBases({ current: all[3] }, all, character)).toEqual([]);
});

it("segue o tipo de defesa do guia, sem comparar com o da peça", () => {
  const list = usableBases(
    { current: all[1], guideBase: all[5] },
    all,
    character,
  );
  expect(list).toEqual([{ base: all[5], gain: undefined }]);
});

it("lugar vazio e sem guia não tem o que sugerir", () => {
  expect(usableBases({}, all, character)).toEqual([]);
});

it("base que concede habilidade só troca por outra com a mesma", () => {
  const sceptre = (name: string, level: number, skill: string) =>
    base(name, level, undefined, {
      type: "Sceptre",
      implicits: [`Grants Skill: Level (1-20) ${skill}`],
    });
  const mine = sceptre("Rattling", 1, "Skeletal Warrior");
  const list = usableBases(
    { current: mine },
    [
      mine,
      sceptre("Stoic", 30, "Discipline"),
      sceptre("Old", 33, "Skeletal Warrior"),
    ],
    character,
  );
  expect(list.map((base) => base.base.name)).toEqual(["Old"]);
});
