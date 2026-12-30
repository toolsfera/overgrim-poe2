import { describe, expect, it } from "vitest";
import { parseBaseData } from "../reference/bases";
import { parseGems } from "../reference/gems";
import {
  baseScore,
  basesForBuild,
  baseReport,
  guideSkillsMissing,
  skillSupportHints,
} from "./guide-hints";
import type { PlannedGem } from "../build-plan/types";
import type { CharacterSnapshot } from "./types";

const BASES = parseBaseData(
  JSON.stringify({
    bases: [
      {
        name: "Rough Greaves",
        type: "Boots",
        subType: "Armour",
        level: 1,
        armour: { armour: 20 },
      },
      {
        name: "Iron Greaves",
        type: "Boots",
        subType: "Armour",
        level: 11,
        armour: { armour: 40 },
      },
      {
        name: "Plated Greaves",
        type: "Boots",
        subType: "Armour",
        level: 45,
        armour: { armour: 174 },
      },
      {
        name: "Runeforged Plated Greaves",
        type: "Boots",
        subType: "Armour",
        level: 45,
        armour: { armour: 174 },
      },
      {
        name: "Bronze Greaves",
        type: "Boots",
        subType: "Armour",
        level: 70,
        armour: { armour: 200 },
      },
      {
        name: "Silk Slippers",
        type: "Boots",
        subType: "Energy Shield",
        level: 50,
        armour: { energyShield: 90 },
      },
      { name: "Gold Ring", type: "Ring", level: 1 },
      {
        name: "Crude Bow",
        type: "Bow",
        level: 1,
        weapon: { physical: [5, 10], aps: 1.2 },
      },
      {
        name: "Recurve Bow",
        type: "Bow",
        level: 16,
        weapon: { physical: [10, 20], aps: 1.1 },
      },
    ],
  }),
)._unsafeUnwrap();

const GEMS = parseGems(
  JSON.stringify({
    gems: [
      {
        name: "Fireball",
        type: "Spell",
        skillTypes: ["Spell", "Projectile", "Hit"],
      },
      {
        name: "Pierce I",
        type: "Support",
        support: true,
        require: ["Projectile"],
      },
      {
        name: "Rapid Attacks I",
        type: "Support",
        support: true,
        require: ["Attack"],
      },
      { name: "Any Support", type: "Support", support: true },
    ],
  }),
)._unsafeUnwrap();

function character(partial: Partial<CharacterSnapshot>): CharacterSnapshot {
  return { level: 50, stats: {}, skills: [], items: [], ...partial };
}

describe("bases melhores no nível", () => {
  it("pontua armas por DPS e peças de defesa pela soma; o resto não tem nota", () => {
    expect(baseScore(BASES[1])).toBe(40);
    expect(baseScore(BASES[8])).toBeCloseTo(16.5);
    expect(baseScore(BASES[6])).toBeUndefined();
  });

  const boots = (baseType: string, rarity: "rare" | "magic" | "unique") => ({
    slot: "boots" as const,
    rarity,
    baseType,
  });
  const row = (
    slot: string,
    partial: Partial<CharacterSnapshot>,
    guide?: Parameters<typeof baseReport>[2],
  ) =>
    baseReport(character(partial), BASES, guide).find(
      (row) => row.slot === slot,
    )!;

  it("sugere bases da mesma classe e perfil que o nível já permite", () => {
    const baseRow = row("boots", {
      items: [boots("Iron Greaves of the Fox", "magic")],
    });
    expect(baseRow.current?.name).toBe("Iron Greaves");
    // Sem a rúnica, sem a de nível 70 e sem a de outro perfil (energia).
    expect(baseRow.state).toBe("better");
    expect(baseRow.better.map((base) => base.base.name)).toEqual([
      "Plated Greaves",
    ]);
  });

  it("quem já tem a melhor vê a próxima e o nível dela", () => {
    const baseRow = row("boots", { items: [boots("Plated Greaves", "rare")] });
    expect(baseRow.state).toBe("best");
    expect(baseRow.next?.base.name).toBe("Bronze Greaves");
  });

  it("segue o tipo de defesa que o guia usa no lugar", () => {
    const baseRow = row(
      "boots",
      { items: [boots("Plated Greaves", "rare")] },
      { boots: { baseType: "Silk Slippers", priorities: [] } },
    );
    expect(baseRow.otherProfile).toBe(true);
    expect(baseRow.better.map((base) => base.base.name)).toEqual([
      "Silk Slippers",
    ]);
  });

  it("diz o atributo que falta para vestir", () => {
    const list = BASES.map((item) =>
      item.name === "Plated Greaves" ? { ...item, str: 60 } : item,
    );
    const items = [boots("Iron Greaves", "rare")];
    const missing = (strength?: number) =>
      baseReport(character({ items, stats: { strength } }), list).find(
        (row) => row.slot === "boots",
      )!.better[0].missing.str;
    expect(missing(45)).toBe(15);
    expect(missing(80)).toBe(0);
    expect(missing()).toBe(0);
  });

  it("todo lugar aparece: vazio, único, joia e base desconhecida", () => {
    const list = baseReport(
      character({
        items: [
          boots("Rough Greaves", "unique"),
          { slot: "ring1", rarity: "rare", baseType: "Gold Ring" },
          { slot: "belt", rarity: "rare", baseType: "Nada Belt" },
          { slot: "weapon1", rarity: "rare", baseType: "Crude Bow" },
        ],
      }),
      BASES,
    );
    const state = Object.fromEntries(list.map((row) => [row.slot, row.state]));
    expect(state).toEqual({
      weapon1: "better",
      helmet: "empty",
      body: "empty",
      gloves: "empty",
      boots: "unique",
      amulet: "empty",
      ring1: "implicit",
      ring2: "empty",
      belt: "unknown",
    });
  });
});

describe("filtro de bases para a build", () => {
  const FIT_BASES = parseBaseData(
    JSON.stringify({
      bases: [
        {
          name: "Twig Focus",
          type: "Focus",
          subType: "Energy Shield",
          level: 1,
          armour: { energyShield: 12 },
        },
        {
          name: "Woven Focus",
          type: "Focus",
          subType: "Energy Shield",
          level: 6,
          int: 11,
          armour: { energyShield: 15 },
        },
        {
          name: "Crystal Focus",
          type: "Focus",
          subType: "Energy Shield",
          level: 26,
          int: 38,
          armour: { energyShield: 29 },
        },
        {
          name: "Heavy Focus",
          type: "Focus",
          subType: "Energy Shield",
          level: 26,
          int: 80,
          armour: { energyShield: 31 },
        },
        {
          name: "Voodoo Focus",
          type: "Focus",
          subType: "Energy Shield",
          level: 33,
          int: 48,
          armour: { energyShield: 34 },
        },
        {
          name: "Plated Focus",
          type: "Focus",
          subType: "Armour",
          level: 10,
          str: 10,
          armour: { armour: 40 },
        },
        {
          name: "Runeforged Crystal Focus",
          type: "Focus",
          subType: "Energy Shield",
          level: 26,
          armour: { energyShield: 29 },
        },
      ],
    }),
  )._unsafeUnwrap();

  const witch = character({
    level: 29,
    stats: { strength: 28, dexterity: 22, intelligence: 60 },
    items: [{ slot: "weapon2", rarity: "rare", baseType: "Woven Focus" }],
  });

  it("deixa só o que o nível e os atributos permitem, no perfil da base atual", () => {
    const fit = basesForBuild(witch, FIT_BASES, "Focus");
    expect([...fit.allowed].sort()).toEqual([
      "Crystal Focus",
      "Twig Focus",
      "Woven Focus",
    ]);
    expect(fit.current?.name).toBe("Woven Focus");
    expect([...fit.better]).toEqual(["Crystal Focus"]);
  });

  it("sem base dessa classe na build, não prende o perfil", () => {
    const fit = basesForBuild({ ...witch, items: [] }, FIT_BASES, "Focus");
    expect(fit.current).toBeNull();
    expect(fit.allowed.has("Plated Focus")).toBe(true);
    expect(fit.better.size).toBe(0);
  });

  it("sem atributos na origem, olha só o nível", () => {
    const fit = basesForBuild({ ...witch, stats: {} }, FIT_BASES, "Focus");
    expect(fit.allowed.has("Heavy Focus")).toBe(true);
    expect(fit.allowed.has("Voodoo Focus")).toBe(false);
  });
});

describe("suportes das skills da build", () => {
  it("separa os suportes que servem dos que não servem", () => {
    const hints = skillSupportHints(
      character({
        skills: [
          {
            label: "Main",
            enabled: true,
            gems: [
              {
                gemId: "SkillGemFireball",
                name: "Fireball",
                level: 10,
                quality: 0,
                isSupport: false,
                enabled: true,
              },
              {
                gemId: "SupportGemPierce",
                name: "Pierce I",
                level: 1,
                quality: 0,
                isSupport: true,
                enabled: true,
              },
              {
                gemId: "SupportGemRapid",
                name: "Rapid Attacks I",
                level: 1,
                quality: 0,
                isSupport: true,
                enabled: true,
              },
              {
                gemId: "SupportGemUnknown",
                name: "Unknown",
                level: 1,
                quality: 0,
                isSupport: true,
                enabled: true,
              },
            ],
          },
          {
            enabled: false,
            gems: [
              {
                gemId: "x",
                name: "Fireball",
                level: 1,
                quality: 0,
                isSupport: false,
                enabled: true,
              },
            ],
          },
          {
            enabled: true,
            gems: [
              {
                gemId: "y",
                name: "Mystery",
                level: 1,
                quality: 0,
                isSupport: false,
                enabled: true,
              },
            ],
          },
        ],
      }),
      GEMS,
    );
    expect(hints).toHaveLength(1);
    expect(hints[0]).toMatchObject({
      label: "Main",
      used: ["Pierce I"],
      misfits: ["Rapid Attacks I"],
      fitting: 2,
    });
    expect(hints[0].skill.name).toBe("Fireball");
  });
});

describe("gemas comparadas com o guia", () => {
  const gem = (gemId: string, name: string, isSupport: boolean) => ({
    gemId,
    name,
    level: 1,
    quality: 0,
    isSupport,
    enabled: true,
  });
  const levels = { min: 1, max: 100 };
  const planned = (gemId: string, supports: string[]): PlannedGem => ({
    gemId,
    metadataPath: `Metadata/Items/Gems/${gemId}`,
    levels,
    supports: supports.map((id) => ({
      gemId: id,
      metadataPath: `Metadata/Items/Gems/${id}`,
      levels,
    })),
  });
  const witch = character({
    skills: [
      {
        enabled: true,
        gems: [
          gem("SkillGemFireball", "Fireball", false),
          gem("SupportGemPierce", "Pierce I", true),
          gem("SupportGemRapid", "Rapid Attacks I", true),
        ],
      },
    ],
  });

  it("marca o suporte que falta e o que o guia não usa", () => {
    const [hint] = skillSupportHints(witch, GEMS, [
      planned("SkillGemFireball", [
        "SupportGemPierce",
        "SupportGemBrutalityTwo",
      ]),
    ]);
    expect(hint.guide).toEqual({
      inGuide: true,
      missing: ["Brutality II"],
      extra: ["Rapid Attacks I"],
      planned: 2,
    });
  });

  it("habilidade fora do guia e habilidade do guia que falta", () => {
    const guide = [planned("SkillGemRaiseZombie", ["SupportGemPierce"])];
    const [hint] = skillSupportHints(witch, GEMS, guide);
    expect(hint.guide?.inGuide).toBe(false);
    expect(guideSkillsMissing(witch, guide)).toEqual([
      { name: "Raise Zombie", supports: ["Pierce I"] },
    ]);
  });

  it("não manda tirar o suporte que o guia pede, mesmo sem servir", () => {
    const [own] = skillSupportHints(witch, GEMS);
    expect(own.misfits).toEqual(["Rapid Attacks I"]);
    const [guided] = skillSupportHints(witch, GEMS, [
      planned("SkillGemFireball", ["SupportGemPierce", "SupportGemRapid"]),
    ]);
    expect(guided.misfits).toEqual([]);
    expect(guided.used).toEqual(["Pierce I", "Rapid Attacks I"]);
  });

  it("sem guia, não compara", () => {
    expect(skillSupportHints(witch, GEMS)[0].guide).toBeUndefined();
  });
});
