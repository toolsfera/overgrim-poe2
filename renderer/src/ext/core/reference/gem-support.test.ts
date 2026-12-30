import { describe, expect, it } from "vitest";
import { parseGems, type Gem } from "./gems";
import { canSupport, supportsFor, typeExpressionMatches } from "./gem-support";

function gems(list: object[]): Gem[] {
  const result = parseGems(JSON.stringify({ gems: list }));

  if (result.isErr()) {
    throw new Error(JSON.stringify(result.error));
  }

  return result.value;
}

/**
 * Tipos copiados do PoB (src/Data/Skills): Fireball, Skeletal Warrior e alguns
 * suportes.
 */
const [fireball, skeletons, barrier, bowOnly, minionOnly, noMinion, anySkill] =
  gems([
    {
      name: "Fireball",
      type: "Spell",
      skillTypes: ["Spell", "Projectile", "Hit", "Area", "Fire"],
    },
    {
      name: "Skeletal Warrior",
      type: "Minion",
      skillTypes: ["Minion", "CreatesMinion", "Persistent"],
      minionTypes: ["Attack", "Hit", "Melee"],
    },
    {
      name: "Unsupportable",
      type: "Buff",
      skillTypes: ["Buff"],
      cannotBeSupported: true,
    },
    {
      name: "Bow Support",
      type: "Support",
      support: true,
      require: ["Attack", "Bow", "AND", "Hit", "AND"],
    },
    {
      name: "Minion Instability",
      type: "Support",
      support: true,
      require: ["CreatesMinion"],
      exclude: ["MinionsAreUndamagable"],
    },
    {
      name: "Hit Support",
      type: "Support",
      support: true,
      require: ["Hit"],
      ignoreMinionTypes: true,
    },
    { name: "Any Support", type: "Support", support: true },
  ]);

describe("suporte que serve na habilidade", () => {
  it("avalia a notação pós-fixa do PoB", () => {
    const types = new Set(["Attack", "Bow", "Hit"]);
    expect(typeExpressionMatches(["Attack", "Bow", "AND"], types)).toBe(true);
    expect(typeExpressionMatches(["Spell", "Bow", "AND"], types)).toBe(false);
    expect(typeExpressionMatches(["Spell", "Bow", "OR"], types)).toBe(true);
    expect(typeExpressionMatches(["Spell", "NOT"], types)).toBe(true);
    // Sem operador, qualquer tipo da lista basta.
    expect(typeExpressionMatches(["Spell", "Hit"], types)).toBe(true);
    expect(typeExpressionMatches([], types)).toBe(false);
  });

  it("segue require, exclude e tipos dos lacaios", () => {
    expect(canSupport(bowOnly, fireball)).toBe(false);
    expect(canSupport(minionOnly, skeletons)).toBe(true);
    expect(canSupport(minionOnly, fireball)).toBe(false);
    expect(canSupport(noMinion, fireball)).toBe(true);
    // O suporte ignora os tipos dos lacaios: o Hit dos esqueletos não conta.
    expect(canSupport(noMinion, skeletons)).toBe(false);
    expect(canSupport(anySkill, fireball)).toBe(true);
    expect(canSupport(anySkill, barrier)).toBe(false);
    // Suporte não recebe suporte.
    expect(canSupport(anySkill, anySkill)).toBe(false);
  });

  it("lista os que servem", () => {
    const all = [fireball, bowOnly, minionOnly, noMinion, anySkill];
    expect(supportsFor(fireball, all).map((gem) => gem.name)).toEqual([
      "Hit Support",
      "Any Support",
    ]);
  });
});
