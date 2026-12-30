import { isRunicVariant, type BaseItem } from "../reference/bases";
import { canSupport, supportsFor } from "../reference/gem-support";
import type { Gem } from "../reference/gems";
import type { SlotRecommendations } from "../build-plan/slot-priorities";
import type { PlannedGem } from "../build-plan/types";
import { gemDisplayName } from "./gem-names";
import {
  EQUIPMENT_SLOTS,
  type CharacterSnapshot,
  type EquipmentSlot,
  type SnapshotGem,
  type SnapshotItem,
} from "./types";

/** Defesas que entram na soma das armaduras (mesmo perfil, então comparáveis). */
const DEFENCES = ["armour", "evasion", "energyShield"] as const;

/**
 * O número que decide se uma base é melhor que outra da mesma classe: DPS para armas com dano,
 * soma das defesas para peças de defesa. Anéis, amuletos, cintos e afins dependem do implícito e
 * não têm comparação: undefined.
 */
export function baseScore(base: BaseItem): number | undefined {
  if (base.stats.dps !== undefined) {
    return base.stats.dps;
  }

  const defence = DEFENCES.reduce(
    (sum, key) => sum + (base.stats[key] ?? 0),
    0,
  );
  return defence > 0 ? defence : undefined;
}

export interface BetterBase {
  base: BaseItem;
  score: number;
  /** Atributos que ainda faltam para vestir (0 quando sobra ou a origem não informa). */
  missing: { str: number; dex: number; int: number };
}

/** Uma peça vestida, o que o guia pede no lugar dela e as bases que valem a troca. */
export interface BaseRow {
  slot: EquipmentSlot;
  item?: SnapshotItem;
  current?: BaseItem;
  /** Base e único do guia para este lugar, na etapa do nível. */
  guideBase?: BaseItem;
  guideUnique?: string;
  /** O guia usa outro tipo de defesa: as sugestões seguem o tipo dele. */
  otherProfile: boolean;
  /** Que o nível já permite, da maior pontuação para a menor. */
  better: BetterBase[];
  /** Com a melhor do nível já vestida: a próxima que ganha dela. */
  next?: BetterBase;
  /**
   * `implicit`: anel, amuleto, cinto e cetro, em que a base não sobe com o nível.
   * `unknown`: a base não está nos nossos dados.
   */
  state: "empty" | "unique" | "better" | "best" | "implicit" | "unknown";
}

/**
 * Todas as peças do personagem, uma linha por lugar. As sugestões ficam na mesma classe e no
 * perfil de defesa que o guia usa ali; sem guia (ou com outra classe), no da peça atual.
 */
export function baseReport(
  character: Pick<CharacterSnapshot, "level" | "items" | "stats">,
  bases: readonly BaseItem[],
  guide: SlotRecommendations = {},
  limit = 2,
): BaseRow[] {
  const byName = new Map(bases.map((base) => [base.name, base]));
  const { strength, dexterity, intelligence } = character.stats;
  const lacks = (need: number, have: number | undefined) =>
    have === undefined ? 0 : Math.max(0, need - have);
  const scored = (base: BaseItem): BetterBase => ({
    base,
    score: baseScore(base) ?? 0,
    missing: {
      str: lacks(base.str, strength),
      dex: lacks(base.dex, dexterity),
      int: lacks(base.int, intelligence),
    },
  });
  return EQUIPMENT_SLOTS.flatMap((slot): BaseRow[] => {
    const item = character.items.find((i) => i.slot === slot);
    const guideBase = byName.get(guide[slot]?.baseType ?? "");
    const row = {
      slot,
      item,
      guideBase,
      guideUnique: guide[slot]?.uniqueName,
      otherProfile: false,
      better: [] as BetterBase[],
    };

    // Mão secundária vazia é normal com arma de duas mãos.
    if (!item) {
      return slot === "weapon2" && !guideBase
        ? []
        : [{ ...row, state: "empty" }];
    }

    if (item.rarity === "unique") {
      return [{ ...row, state: "unique" }];
    }

    const current = baseOf(item, byName);

    if (!current) {
      return [{ ...row, state: "unknown" }];
    }

    const currentScore = baseScore(current);

    if (currentScore === undefined) {
      return [{ ...row, current, state: "implicit" }];
    }

    const profile = guideBase?.type === current.type ? guideBase : current;
    const otherProfile = profile.subType !== current.subType;
    const candidates = bases
      .filter(
        (base) =>
          base.type === current.type &&
          base.subType === profile.subType &&
          base.name !== current.name &&
          !isRunicVariant(base.name),
      )
      .map(scored)
      // Outro tipo de defesa não se compara pela soma: vale a melhor do tipo certo.
      .filter((base) => base.score > (otherProfile ? 0 : currentScore));
    const better = candidates
      .filter((candidate) => candidate.base.level <= character.level)
      .sort(
        (left, right) =>
          right.score - left.score || right.base.level - left.base.level,
      )
      .slice(0, limit);
    const next = better.length
      ? undefined
      : candidates.sort((left, right) => left.base.level - right.base.level)[0];
    return [
      {
        ...row,
        current,
        otherProfile,
        better,
        next,
        state: better.length ? "better" : "best",
      },
    ];
  });
}

/** O nível e os atributos já deixam vestir? Atributo que a origem não informa não impede. */
export function canWear(
  base: BaseItem,
  { level, stats }: Pick<CharacterSnapshot, "level" | "stats">,
): boolean {
  const meets = (need: number, have: number | undefined) =>
    have === undefined || need <= have;
  return (
    base.level <= level &&
    meets(base.str, stats.strength) &&
    meets(base.dex, stats.dexterity) &&
    meets(base.int, stats.intelligence)
  );
}

export interface BuildBaseFit {
  /** Bases da classe que o personagem veste agora (nível e atributos) e no perfil da atual. */
  allowed: Set<string>;
  /** Base que a build usa nesta classe, se usa. */
  current: BaseItem | null;
  /** Das permitidas, as que têm mais DPS ou defesa que a atual. */
  better: Set<string>;
}

/**
 * Filtro "para a build" da tabela de bases: na classe escolhida, as bases que o personagem já
 * pode usar pelo nível e pelos atributos (quando a origem informa) e, se ele já usa uma base
 * dessa classe, só as do mesmo perfil (o subtipo: só energia, armadura e evasão...).
 */
export function basesForBuild(
  character: Pick<CharacterSnapshot, "level" | "items" | "stats">,
  bases: readonly BaseItem[],
  itemClass: string,
): BuildBaseFit {
  const byName = new Map(bases.map((base) => [base.name, base]));
  const current =
    character.items
      .map((item) => baseOf(item, byName))
      .find((item) => item?.type === itemClass) ?? null;
  const allowed = new Set<string>();

  for (const base of bases) {
    if (base.type !== itemClass || isRunicVariant(base.name)) {
      continue;
    }

    if (current && base.subType !== current.subType) {
      continue;
    }

    if (canWear(base, character) || base.name === current?.name) {
      allowed.add(base.name);
    }
  }

  const currentScore = current ? (baseScore(current) ?? 0) : 0;
  const better = new Set(
    current
      ? [...allowed].filter(
          (name) =>
            name !== current.name &&
            (baseScore(byName.get(name)!) ?? 0) > currentScore,
        )
      : [],
  );
  return { allowed, current, better };
}

export function baseOf(
  item: SnapshotItem,
  byName: Map<string, BaseItem>,
): BaseItem | undefined {
  if (item.rarity === "unique" || !item.baseType) {
    return undefined;
  }

  const exact = byName.get(item.baseType);

  if (exact || item.rarity !== "magic") {
    return exact;
  }

  // Mágicos trazem prefixo e sufixo no nome ("Plated Greaves of the Fox"): fica a base mais longa
  // que aparece inteira no nome.
  const padded = ` ${item.baseType} `;
  let best: BaseItem | undefined;

  for (const [name, base] of byName) {
    if (
      padded.includes(` ${name} `) &&
      name.length > (best?.name.length ?? 0)
    ) {
      best = base;
    }
  }

  return best;
}

export interface SkillSupportHint {
  /** Gema de habilidade do grupo, como está nos dados de gemas. */
  skill: Gem;
  /** O id dela no jogo (`SkillGemSummonSpectre`), que o PoB também usa. */
  gemId: string;
  label?: string;
  /** Habilidade concedida nativamente por um item equipado (não ocupa slot de gema). */
  fromItem?: boolean;
  /** Suportes do grupo que servem na habilidade. */
  used: string[];
  /** Suportes do grupo que não servem nela (o PoB os ignora no cálculo). */
  misfits: string[];
  /** Quantos suportes do jogo servem na habilidade. */
  fitting: number;
  /** Comparação com o guia; ausente sem guia carregado. */
  guide?: SkillGuideDiff;
}

export interface SkillGuideDiff {
  /** A habilidade está no guia nesta etapa. */
  inGuide: boolean;
  /** Suportes que o guia põe nela e o personagem não tem (nome em inglês). */
  missing: string[];
  /** Suportes ligados que o guia não usa nela (nome em inglês): candidatos a troca. */
  extra: string[];
  /** Quantos suportes o guia põe nela. */
  planned: number;
}

/** Habilidade que o guia usa nesta etapa e o personagem não tem. */
export interface GuideSkillMissing {
  name: string;
  supports: string[];
}

/** Nome em inglês de uma gema do guia: o do PoB se o personagem a tem, senão pelo id. */
function plannedName(
  gemId: string,
  character: Pick<CharacterSnapshot, "skills">,
) {
  for (const group of character.skills) {
    const gem = group.gems.find((gem) => gem.gemId === gemId);

    if (gem) {
      return gem.name;
    }
  }

  return gemDisplayName(gemId);
}

/** O id de um reforço do guia pelo nome que a tela mostra. */
export function supportIdOf(
  name: string,
  guideGems: readonly PlannedGem[],
  character: Pick<CharacterSnapshot, "skills">,
): string | undefined {
  return guideGems
    .flatMap(({ supports }) => supports)
    .find(({ gemId }) => plannedName(gemId, character) === name)?.gemId;
}

/** Habilidades do guia (etapa atual) que não estão em nenhum grupo ativo do personagem. */
export function guideSkillsMissing(
  character: Pick<CharacterSnapshot, "skills">,
  guideGems: readonly PlannedGem[],
): GuideSkillMissing[] {
  const groups = character.skills.filter((skill) => skill.enabled);
  return guideGems
    .filter(
      (planned) =>
        !groups.some((group) =>
          group.gems.some((gem) => gem.enabled && gem.gemId === planned.gemId),
        ),
    )
    .map((planned) => ({
      name: plannedName(planned.gemId, character),
      supports: planned.supports.map((support) =>
        plannedName(support.gemId, character),
      ),
    }));
}

/**
 * Para cada grupo de gemas ligado: a habilidade, os suportes que servem nela e os que não servem.
 * As gemas são achadas pelo nome em inglês que o PoB salva (`nameSpec`). Grupos com mais de uma
 * habilidade olham só a primeira.
 */
export function skillSupportHints(
  character: Pick<CharacterSnapshot, "skills">,
  gems: readonly Gem[],
  guideGems?: readonly PlannedGem[],
): SkillSupportHint[] {
  const byName = new Map(gems.map((gem) => [gem.name, gem]));
  const out: SkillSupportHint[] = [];

  for (const group of character.skills) {
    if (!group.enabled) {
      continue;
    }

    const active = group.gems.filter((gem) => gem.enabled);
    const found = active
      .filter((gem) => !gem.isSupport)
      .map(({ name, gemId }) => ({
        // "Spectre: Vaal Guard": a gema é Spectre, o resto é o monstro.
        skill: byName.get(name) ?? byName.get(name.split(": ")[0]),
        gemId,
      }))
      .find(({ skill }) => skill !== undefined && !skill.support);

    if (!found?.skill) {
      continue;
    }

    const { skill, gemId } = found;
    const guide = guideGems
      ? guideDiff(active, guideGems, character)
      : undefined;
    /** Se o guia pede, não se manda tirar: a troca seguinte seria pôr de volta, sem fim. */
    const asked = (name: string) =>
      guide?.inGuide === true && !guide.extra.includes(name);
    const used: string[] = [];
    const misfits: string[] = [];

    for (const gem of active.filter((gem) => gem.isSupport)) {
      const support = byName.get(gem.name);

      if (!support) {
        continue;
      }

      const stays = canSupport(support, skill) || asked(gem.name);
      (stays ? used : misfits).push(support.name);
    }

    out.push({
      skill,
      gemId,
      label: group.label,
      ...(group.fromItem ? { fromItem: true } : {}),
      used,
      misfits,
      fitting: supportsFor(skill, gems).length,
      guide,
    });
  }

  return out;
}

/** O grupo contra a gema do guia que está nele (mesmo id de metadados, como no diff). */
function guideDiff(
  active: readonly SnapshotGem[],
  guideGems: readonly PlannedGem[],
  character: Pick<CharacterSnapshot, "skills">,
): SkillGuideDiff {
  const planned = guideGems.find((guideGem) =>
    active.some((gem) => !gem.isSupport && gem.gemId === guideGem.gemId),
  );

  if (!planned) {
    return { inGuide: false, missing: [], extra: [], planned: 0 };
  }

  const has = new Set(active.map((gem) => gem.gemId));
  const wanted = new Set(planned.supports.map((support) => support.gemId));
  return {
    inGuide: true,
    missing: planned.supports
      .filter((support) => !has.has(support.gemId))
      .map((support) => plannedName(support.gemId, character)),
    extra: active
      .filter((gem) => gem.isSupport && !wanted.has(gem.gemId))
      .map((gem) => gem.name),
    planned: planned.supports.length,
  };
}
