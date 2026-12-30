import type { EquipmentSlot } from "../build-checker/types";
import { planStageForLevel } from "./plan-stage";
import {
  extractSlotRecommendation,
  parseStatPriority,
  type SlotRecommendation,
  type StatPriority,
} from "./stat-priority";
import type { BuildPlan } from "./types";

/**
 * Inventários do `.build.json` que viram slots do snapshot. `Weapon2`/`Offhand2` são a
 * troca de arma e frascos/charms não entram.
 */
export const PLAN_SLOTS: Record<string, EquipmentSlot> = {
  Weapon1: "weapon1",
  Offhand1: "weapon2",
  Helm1: "helmet",
  BodyArmour1: "body",
  Gloves1: "gloves",
  Boots1: "boots",
  Amulet1: "amulet",
  Ring1: "ring1",
  Ring2: "ring2",
  Belt1: "belt",
};

export type SlotRecommendations = Partial<
  Record<EquipmentSlot, SlotRecommendation>
>;

/** A "Stat Priority" de cada slot na etapa do guia para este nível. */
export function slotRecommendations(
  plan: BuildPlan,
  level: number,
): SlotRecommendations {
  const out: SlotRecommendations = {};

  for (const planned of planStageForLevel(plan, level).slots) {
    const slot = PLAN_SLOTS[planned.inventoryId];

    if (!slot || out[slot]) {
      continue;
    }

    const recommendation = extractSlotRecommendation(planned.noteText ?? "");

    if (
      recommendation.priorities.length ||
      recommendation.baseType ||
      planned.uniqueName
    ) {
      out[slot] = planned.uniqueName
        ? { ...recommendation, uniqueName: planned.uniqueName }
        : recommendation;
    }
  }

  return out;
}

/**
 * Prioridades de vários slots juntas (os dois anéis), sem repetir o mesmo stat:
 * fica o melhor lugar na lista.
 */
export function mergePriorities(
  recommendations: Array<SlotRecommendation | undefined>,
): StatPriority[] {
  const best = new Map<string, StatPriority>();

  for (const recommendation of recommendations) {
    for (const priority of recommendation?.priorities ?? []) {
      const key = priority.template.toLowerCase();
      const current = best.get(key);

      if (!current || priority.rank < current.rank) {
        best.set(key, priority);
      }
    }
  }

  return [...best.values()].sort((left, right) => left.rank - right.rank);
}

/**
 * Stats de outro alvo ou penetração: não contam para os pseudos do personagem
 * ("total Resistance"); quando o guia pede o próprio stat de aliado, vale o texto exato.
 */
const OTHER_TARGET = /^(?:Allies|Minions|Enemies|Totems)\b|Penetrat/i;
const ANY_RES =
  /^#% to (?:all Elemental Resistances|(?:Fire|Cold|Lightning|Chaos) Resistance|(?:Fire|Cold|Lightning) and (?:Fire|Cold|Lightning|Chaos) Resistances)$/i;
const ELEMENTAL_RES =
  /^#% to (?:all Elemental Resistances|(?:Fire|Cold|Lightning) Resistance|(?:Fire|Cold|Lightning) and (?:Fire|Cold|Lightning) Resistances)$/i;
const ATTRIBUTE =
  /^# to (?:Strength|Dexterity|Intelligence|all Attributes|(?:Strength|Dexterity|Intelligence) and (?:Strength|Dexterity|Intelligence))$/i;

export type PseudoKind =
  "elemental_res" | "res" | "attributes" | "life" | "energy_shield" | "mana";

/** Os pseudos do Maxroll ("Pseudo +#% total Resistance") viram um teste do mod. */
const PSEUDO: Array<[RegExp, RegExp, PseudoKind]> = [
  [/total elemental resistance/i, ELEMENTAL_RES, "elemental_res"],
  [/total resistance/i, ANY_RES, "res"],
  [/total attributes/i, ATTRIBUTE, "attributes"],
  [/total maximum life/i, /^# to maximum Life$/i, "life"],
  [
    /total maximum energy shield/i,
    /^# to maximum Energy Shield$/i,
    "energy_shield",
  ],
  [/total maximum mana/i, /^# to maximum Mana$/i, "mana"],
];

/** Qual soma o pseudo pede (para mostrar no idioma do app); undefined se desconhecido. */
export function pseudoKind(priority: StatPriority): PseudoKind | undefined {
  if (!priority.isPseudo) {
    return undefined;
  }

  return PSEUDO.find(([name]) => name.test(priority.template))?.[2];
}

/** "+(10-15)% to Fire Resistance", "+#% to Fire Resistance" → "#% to Fire Resistance". */
export function statTemplate(text: string): string {
  return parseStatPriority(0, text.trim()).template;
}

/**
 * A prioridade do guia que um stat atende, se houver. Aceita a ref do trade ou o
 * texto do PoB (com faixas); mods de duas linhas valem pela melhor linha.
 */
export function priorityFor(
  text: string,
  priorities: readonly StatPriority[],
): StatPriority | undefined {
  if (!priorities.length) {
    return undefined;
  }

  const templates = text.split("\n").map(statTemplate);
  let best: StatPriority | undefined;

  for (const priority of priorities) {
    if (best && best.rank <= priority.rank) {
      continue;
    }

    if (templates.some((template) => matches(template, priority))) {
      best = priority;
    }
  }

  return best;
}

function matches(template: string, priority: StatPriority): boolean {
  if (priority.isPseudo) {
    if (OTHER_TARGET.test(template)) {
      return false;
    }

    const rule = PSEUDO.find(([name]) => name.test(priority.template));
    return rule ? rule[1].test(template) : false;
  }

  return template.toLowerCase() === priority.template.toLowerCase();
}
