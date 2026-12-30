import { describe, expect, it } from "vitest";
import type { BuildForFit } from "./build-fit";
import { modInterest } from "./mod-interest";

const build = (gemTags: Record<string, string[]>) =>
  ({
    character: { stats: {}, items: [], skills: [] },
    findings: [],
    gemTags: new Map(Object.entries(gemTags)),
  }) as unknown as BuildForFit;

const minions = build({ "Skeletal Warrior": ["Minion", "Physical", "Attack"] });
const spark = build({ Spark: ["Spell", "Lightning", "Projectile"] });
const kind = (ref: string, fit = minions) => modInterest(ref, ref, fit)?.kind;

describe("modInterest", () => {
  it("bônus de aliados na presença vale para quem usa lacaios", () => {
    for (const ref of [
      "Allies in your Presence have #% to all Elemental Resistances",
      "Allies in your Presence Regenerate # Life per second",
      "Minions have #% increased maximum Life",
    ]) {
      expect(kind(ref)).toBe("minions");
      expect(kind(ref, spark)).toBeUndefined();
    }
  });

  it("dano só interessa se uma habilidade do personagem tem todos os tipos", () => {
    expect(modInterest("", "#% increased Lightning Damage", spark)).toEqual({
      kind: "skills",
      gems: ["Spark"],
    });
    expect(kind("#% increased Cast Speed", spark)).toBe("skills");
    expect(kind("Adds # to # Lightning Damage to Attacks", spark)).toBe(
      undefined,
    );
    // O dano do lacaio não usa o bônus do personagem.
    expect(kind("#% increased Physical Damage")).toBeUndefined();
  });

  it("reconhece o que serve para qualquer personagem", () => {
    expect(kind("# to maximum Mana")).toBe("mana");
    expect(kind("+#% to Fire and Cold Resistances")).toBe("resist");
    expect(kind("# to all Attributes")).toBe("attribute");
    expect(kind("#% increased Movement Speed")).toBe("movement");
    expect(kind("#% increased Rarity of Items found")).toBe("loot");
    expect(kind("# to maximum Life")).toBe("defence");
  });

  it("não elogia perda, inimigo nem o que não conhece", () => {
    expect(
      modInterest("-20 de mana máximo", "# to maximum Mana", spark),
    ).toBeUndefined();
    expect(kind("Enemies in your Presence have #% increased Damage")).toBe(
      undefined,
    );
    expect(kind("#% increased Block chance")).toBeUndefined();
  });
});
