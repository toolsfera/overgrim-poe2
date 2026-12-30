import { stageRange } from "../build-plan/stage-step";
import type { BuildPlan, PlannedGem } from "../build-plan/types";
import { canSupport } from "../reference/gem-support";
import { gemAttribute, type Gem, type GemAttribute } from "../reference/gems";
import { MAX_CHARACTER_LEVEL } from "../shared/level-range";
import type { GemStep } from "./gem-steps";
import type { CharacterSnapshot } from "./types";

/** Uso e capacidade estimada de suportes por atributo (PoE 2: 1 suporte a cada 5 pontos). */
export type SupportCapacity = Record<
  GemAttribute,
  { used: number; max?: number }
>;

export const ATTRS: readonly GemAttribute[] = ["str", "dex", "int"];

/**
 * Conta suportes ativos equipados por atributo principal e estima a capacidade pelos stats do PoB.
 */
export function supportCapacity(
  character: Pick<CharacterSnapshot, "stats" | "skills">,
  gems: ReadonlyMap<string, Gem>,
): SupportCapacity {
  const used: Record<GemAttribute, number> = { str: 0, dex: 0, int: 0 };

  for (const group of character.skills) {
    if (!group.enabled) {
      continue;
    }

    for (const gem of group.gems) {
      if (!gem.enabled || !gem.isSupport) {
        continue;
      }

      const info = gems.get(gem.name);

      if (!info) {
        continue;
      }

      const attr = gemAttribute(info);

      if (attr) {
        used[attr]++;
      }
    }
  }

  const { strength, dexterity, intelligence } = character.stats;
  return {
    str: {
      used: used.str,
      max: strength !== undefined ? Math.floor(strength / 5) : undefined,
    },
    dex: {
      used: used.dex,
      max: dexterity !== undefined ? Math.floor(dexterity / 5) : undefined,
    },
    int: {
      used: used.int,
      max:
        intelligence !== undefined ? Math.floor(intelligence / 5) : undefined,
    },
  };
}

/**
 * Avisa se colocar `put` no lugar de `take` vai estourar a capacidade do atributo.
 */
export function attributeOverflow(
  take: string | undefined,
  put: string | undefined,
  capacity: SupportCapacity,
  gems: ReadonlyMap<string, Gem>,
): GemAttribute | null {
  if (!put) {
    return null;
  }

  const putGem = gems.get(put);

  if (!putGem) {
    return null;
  }

  const putAttr = gemAttribute(putGem);

  if (!putAttr) {
    return null;
  }

  const max = capacity[putAttr].max;

  if (max === undefined || capacity[putAttr].used < max) {
    return null;
  }

  if (take) {
    const takeGem = gems.get(take);

    if (takeGem && gemAttribute(takeGem) === putAttr) {
      return null;
    }
  }

  return putAttr;
}

export type StepRole =
  | "useless"
  | "free_str"
  | "free_dex"
  | "free_int"
  | "free_slot"
  | "upgrade"
  | "survival"
  | "clear"
  | "utility";

const SURVIVAL_RE =
  /\b(life|energy shield|armour|evasion|guard|defend|meat shield|last gasp|vitality|block|leech|regen)\b/i;
const CLEAR_RE =
  /\b(aoe|area|splash|chain|fork|pierce|nova|projectile|proliferation|spread|echo|multistrike)\b/i;

/**
 * Papel curto do passo para substituir o ruído de `0% dano` quando a troca não muda DPS/EHP.
 */
export function stepRole(
  step: Pick<GemStep, "kind" | "useless">,
  putGem?: Gem,
  takeGem?: Gem,
): StepRole {
  if (step.useless) {
    return "useless";
  }

  if (step.kind === "remove") {
    const attr = takeGem ? gemAttribute(takeGem) : null;

    if (attr === "str") {
      return "free_str";
    }

    if (attr === "dex") {
      return "free_dex";
    }

    if (attr === "int") {
      return "free_int";
    }

    return "free_slot";
  }

  if (step.kind === "upgrade") {
    return "upgrade";
  }

  if (putGem) {
    const text = `${putGem.name} ${putGem.tags.join(" ")}`;

    if (SURVIVAL_RE.test(text) && !/minion instability/i.test(putGem.name)) {
      return "survival";
    }

    if (CLEAR_RE.test(text)) {
      return "clear";
    }
  }

  return "utility";
}

export type UncutGemKind = "skill" | "spirit" | "support";

export interface UncutGemInfo {
  kind: UncutGemKind;
  level: number;
}

const UNCUT_RE = /^Uncut (Skill|Spirit|Support) Gem(?:\s*\(Level (\d+)\))?$/i;

/** Reconhece pedras brutas (`Uncut Skill/Spirit/Support Gem`) e extrai tipo e nível. */
export function parseUncutGem(item: {
  info: { refName: string };
  gemLevel?: number;
}): UncutGemInfo | null {
  const match = UNCUT_RE.exec(item.info.refName.trim());

  if (!match) {
    return null;
  }

  const kind = match[1].toLowerCase() as UncutGemKind;
  const fromName = match[2] ? Number(match[2]) : undefined;
  const level =
    item.gemLevel && item.gemLevel > 0
      ? item.gemLevel
      : fromName && fromName > 0
        ? fromName
        : 1;
  return { kind, level };
}

const SPIRIT_TAGS = new Set(["Persistent", "Spirit", "Aura", "Meta"]);

/** Indica se a habilidade sai de uma Gema de Espírito Bruta. */
export function isSpiritSkill(gem: Gem): boolean {
  if (gem.support) {
    return false;
  }

  return gem.type === "Buff" || gem.tags.some((t) => SPIRIT_TAGS.has(t));
}

export interface OverlayStepSummary {
  kind: GemStep["kind"];
  takeRef?: string;
  putRef?: string;
  gain?: { damage: number; life: number; share: number; own: boolean };
  role: StepRole;
}

export interface OverlayCardSummary {
  skillRef: string;
  skillName: string;
  missing: boolean;
  steps: OverlayStepSummary[];
}

export interface UncutSuggestion {
  kind: "support" | "new-skill" | "level-up";
  gemRef: string;
  skillName: string;
  action: GemStep["kind"] | "level-up";
  replacesRef?: string;
  tier?: number;
  nowLevel?: number;
  role?: StepRole;
  gain?: { damage: number; life: number; share: number; own: boolean };
}

const gainWorth = (gain?: { share: number; life: number }) =>
  gain ? gain.share + gain.life : 0;

/** Lista os passos pendentes da build/guia que cabem na pedra bruta de tipo e nível `N`. */
export function uncutGemSuggestions(
  uncut: UncutGemInfo,
  input: {
    cards: readonly OverlayCardSummary[];
    lowGems: readonly { ref: string; name: string; now: number }[];
    gems: ReadonlyMap<string, Gem>;
  },
): UncutSuggestion[] {
  if (uncut.kind === "support") {
    const out: UncutSuggestion[] = [];

    for (const card of input.cards) {
      if (card.missing) {
        continue;
      }

      for (const step of card.steps) {
        if (step.kind === "remove" || !step.putRef) {
          continue;
        }

        const gem = input.gems.get(step.putRef);
        const tier = gem?.tier ?? 0;

        if (tier <= 0 || tier > uncut.level) {
          continue;
        }

        out.push({
          kind: "support",
          gemRef: step.putRef,
          skillName: card.skillName,
          action: step.kind,
          replacesRef: step.takeRef,
          tier,
          role: step.role,
          gain: step.gain,
        });
      }
    }

    return out.sort(
      (left, right) =>
        gainWorth(right.gain) - gainWorth(left.gain) ||
        (right.tier ?? 0) - (left.tier ?? 0),
    );
  }

  const wantSpirit = uncut.kind === "spirit";
  const out: UncutSuggestion[] = [];

  for (const card of input.cards) {
    if (!card.missing) {
      continue;
    }

    const gem = input.gems.get(card.skillRef);

    if (!gem) {
      continue;
    }

    if (isSpiritSkill(gem) !== wantSpirit) {
      continue;
    }

    const tier = gem.tier > 0 ? gem.tier : 1;

    if (tier > uncut.level) {
      continue;
    }

    out.push({
      kind: "new-skill",
      gemRef: card.skillRef,
      skillName: card.skillName,
      action: "add",
      tier,
    });
  }

  for (const low of input.lowGems) {
    if (low.now >= uncut.level) {
      continue;
    }

    const gem = input.gems.get(low.ref);

    if (gem && isSpiritSkill(gem) !== wantSpirit) {
      continue;
    }

    out.push({
      kind: "level-up",
      gemRef: low.ref,
      skillName: low.name,
      action: "level-up",
      nowLevel: low.now,
    });
  }

  return out;
}

export type ReadyGemHint =
  | {
      status: "needed";
      skillName: string;
      action: GemStep["kind"];
      replacesRef?: string;
      gain?: { damage: number; life: number; share: number; own: boolean };
    }
  | { status: "equipped"; skillName: string }
  | { status: "outside" };

/** Indica se uma gema já cortada entra na build, onde encaixa e se substitui outra. */
export function readyGemBuildHint(
  gemName: string,
  input: {
    cards: readonly OverlayCardSummary[];
    character: Pick<CharacterSnapshot, "skills">;
    guideGems?: readonly PlannedGem[];
  },
): ReadyGemHint {
  for (const card of input.cards) {
    if (card.missing && card.skillRef === gemName) {
      return { status: "needed", skillName: card.skillName, action: "add" };
    }

    const step = card.steps.find((step) => step.putRef === gemName);

    if (step) {
      return {
        status: "needed",
        skillName: card.skillName,
        action: step.kind,
        replacesRef: step.takeRef,
        gain: step.gain,
      };
    }
  }

  for (const group of input.character.skills) {
    if (!group.enabled) {
      continue;
    }

    const active = group.gems.filter((gem) => gem.enabled);
    const match = active.find(
      (gem) => gem.name === gemName || gem.name.split(": ")[0] === gemName,
    );

    if (match) {
      const skill = active.find((gem) => !gem.isSupport);
      return {
        status: "equipped",
        skillName: skill?.name ?? match.name,
      };
    }
  }

  return { status: "outside" };
}

/**
 * Verifica se o suporte indicado pelo guia realmente encaixa na habilidade segundo os dados do PoE 2.
 */
export type GuideIncompatibility = "undamageable_minions" | "incompatible";

export function guideIncompatibility(
  skillRef: string | undefined,
  putRef: string | undefined,
  gems: ReadonlyMap<string, Gem>,
): GuideIncompatibility | undefined {
  if (!skillRef || !putRef) {
    return undefined;
  }

  const skill = gems.get(skillRef.split(": ")[0]);
  const support = gems.get(putRef);

  if (!skill || !support || !support.support || skill.support) {
    return undefined;
  }

  if (canSupport(support, skill)) {
    return undefined;
  }

  if (
    support.exclude.includes("MinionsAreUndamagable") &&
    skill.skillTypes.includes("MinionsAreUndamagable")
  ) {
    return "undamageable_minions";
  }

  return "incompatible";
}

/** Próximo nível em que as gemas do guia mudam; null se já está na etapa final. */
export function nextGemStageLevel(
  plan: BuildPlan | undefined,
  level: number,
): number | null {
  if (!plan) {
    return null;
  }

  const range = stageRange(plan, level);
  return range.max < MAX_CHARACTER_LEVEL ? range.max + 1 : null;
}
