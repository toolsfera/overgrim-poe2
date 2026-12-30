import type { CharacterSnapshot, EquipmentSlot } from "./types";
import { chaosTargetAt, curveAt, type FundamentalsRules } from "./rules";

export type FindingArea = "resistances" | "pool" | "gems" | "slots" | "plan";
/** 3 = resolver primeiro. */
export type FindingPriority = 1 | 2 | 3;

/**
 * Um problema encontrado. A tela monta o texto (`ext.build_checker.report`)
 * com `params`, então o core não carrega frases.
 */
export interface Finding {
  kind: FindingKind;
  area: FindingArea;
  priority: FindingPriority;
  params: Record<string, string | number>;
  slot?: EquipmentSlot;
}

export type FindingKind =
  | "elemental-res-below-cap"
  | "chaos-res-low"
  | "pool-low"
  | "skill-gem-low"
  | "skill-without-supports"
  | "spirit-unused"
  | "slot-empty"
  | "leveling-item"
  // Diferenças em relação à etapa do guia (diff-plan.ts)
  | "plan-skill-missing"
  | "plan-support-missing"
  | "plan-unique-missing";

/** Slots que todo personagem deveria preencher (a mão secundária depende da arma). */
const REQUIRED_SLOTS: readonly EquipmentSlot[] = [
  "weapon1",
  "helmet",
  "body",
  "gloves",
  "boots",
  "amulet",
  "ring1",
  "ring2",
  "belt",
];

const ELEMENTS = [
  ["fire", "fireResist"],
  ["cold", "coldResist"],
  ["lightning", "lightningResist"],
] as const;

/**
 * Regras de fundamentos da v1 (SPEC 3.4). Só avalia o que a origem informou:
 * um stat ausente no snapshot não vira problema.
 * Resultado ordenado por prioridade (maior primeiro), estável dentro da mesma.
 */
export function checkFundamentals(
  character: CharacterSnapshot,
  rules: FundamentalsRules,
): Finding[] {
  const findings = [
    ...checkResistances(character, rules),
    ...checkPool(character, rules),
    ...checkGems(character, rules),
    ...checkSlots(character, rules),
  ];
  return sortByPriority(findings);
}

/** Maior prioridade primeiro, preservando a ordem original dentro da mesma prioridade. */
export function sortByPriority(findings: Finding[]): Finding[] {
  return findings
    .map((finding, i) => [finding, i] as const)
    .sort(
      ([left, leftIndex], [right, rightIndex]) =>
        right.priority - left.priority || leftIndex - rightIndex,
    )
    .map(([finding]) => finding);
}

function checkResistances(
  snapshot: CharacterSnapshot,
  rules: FundamentalsRules,
): Finding[] {
  const out: Finding[] = [];
  const cap = rules.resistances.elementalCap;

  for (const [element, key] of ELEMENTS) {
    const value = snapshot.stats[key];

    if (value === undefined || value >= cap) {
      continue;
    }

    const missing = cap - value;
    out.push({
      kind: "elemental-res-below-cap",
      area: "resistances",
      priority: missing >= 20 ? 3 : 2,
      params: { element, value, cap, missing },
    });
  }

  const chaos = snapshot.stats.chaosResist;
  const chaosTarget = chaosTargetAt(rules, snapshot.level);

  if (chaos !== undefined && chaosTarget !== undefined && chaos < chaosTarget) {
    out.push({
      kind: "chaos-res-low",
      area: "resistances",
      priority: 1,
      params: {
        value: chaos,
        target: chaosTarget,
        missing: chaosTarget - chaos,
      },
    });
  }

  return out;
}

function checkPool(
  snapshot: CharacterSnapshot,
  rules: FundamentalsRules,
): Finding[] {
  const { life, energyShield } = snapshot.stats;

  if (life === undefined && energyShield === undefined) {
    return [];
  }

  const expected = curveAt(rules.pool, snapshot.level);

  if (expected === undefined) {
    return [];
  }

  const pool = (life ?? 0) + (energyShield ?? 0);

  if (pool >= expected) {
    return [];
  }

  return [
    {
      kind: "pool-low",
      area: "pool",
      priority: pool < expected * 0.75 ? 3 : 2,
      params: {
        pool,
        expected: Math.round(expected),
        life: life ?? 0,
        energyShield: energyShield ?? 0,
      },
    },
  ];
}

function checkGems(
  snapshot: CharacterSnapshot,
  rules: FundamentalsRules,
): Finding[] {
  const out: Finding[] = [];
  const expected = curveAt(rules.gems.skillGemLevel, snapshot.level);
  const groups = snapshot.skills.filter((skill) => skill.enabled);

  for (const group of groups) {
    const actives = group.gems.filter((gem) => gem.enabled && !gem.isSupport);

    if (!actives.length) {
      continue;
    }

    if (expected !== undefined) {
      const minLevel = Math.floor(expected);

      for (const gem of actives) {
        if (gem.level >= minLevel) {
          continue;
        }

        out.push({
          kind: "skill-gem-low",
          area: "gems",
          priority: 2,
          params: { gem: gem.name, level: gem.level, expected: minLevel },
        });
      }
    }

    if (!group.gems.some((gem) => gem.enabled && gem.isSupport)) {
      out.push({
        kind: "skill-without-supports",
        area: "gems",
        priority: 1,
        params: { gem: actives[0].name },
      });
    }
  }

  const unused = snapshot.stats.spiritUnreserved;

  if (unused !== undefined && unused >= rules.gems.unusedSpiritWarnAt) {
    out.push({
      kind: "spirit-unused",
      area: "gems",
      priority: 1,
      params: { unused },
    });
  }

  return out;
}

function checkSlots(
  snapshot: CharacterSnapshot,
  rules: FundamentalsRules,
): Finding[] {
  const out: Finding[] = [];
  const bySlot = new Map(snapshot.items.map((item) => [item.slot, item]));

  for (const slot of REQUIRED_SLOTS) {
    if (!bySlot.has(slot)) {
      out.push({
        kind: "slot-empty",
        area: "slots",
        priority: 3,
        params: { slot },
        slot,
      });
    }
  }

  for (const item of snapshot.items) {
    // Únicos de nível baixo costumam ser escolha da build, não esquecimento.
    if (item.rarity === "unique" || item.requiredLevel === undefined) {
      continue;
    }

    // O cetro não fica mais forte com o nível da base: ela só escolhe a habilidade.
    if (/\bSceptre\b/.test(item.baseType ?? "")) {
      continue;
    }

    const gap = snapshot.level - item.requiredLevel;

    if (gap < rules.slots.levelingItemGap) {
      continue;
    }

    out.push({
      kind: "leveling-item",
      area: "slots",
      priority: 2,
      params: { slot: item.slot, requiredLevel: item.requiredLevel, gap },
      slot: item.slot,
    });
  }

  return out;
}
