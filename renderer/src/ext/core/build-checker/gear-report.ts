import { priorityFor } from "../build-plan/slot-priorities";
import type { SlotRecommendations } from "../build-plan/slot-priorities";
import type { StatPriority } from "../build-plan/stat-priority";
import type { BaseItem } from "../reference/bases";
import { baseReport, type BaseRow } from "./guide-hints";
import { chaosTargetAt, curveAt, type FundamentalsRules } from "./rules";
import type { CharacterSnapshot } from "./types";

/** Um número de defesa e o quanto se espera dele no nível. */
export interface DefenceRow {
  id: "pool" | "fire" | "cold" | "lightning" | "chaos" | "spirit";
  value: number;
  /** Ausente quando o nível ainda não cobra nada. */
  target?: number;
  state: "ok" | "low" | "bad";
}

const FAR_BELOW = 0.75;
/** Resistência que falta para o número virar vermelho. */
const RES_GAP = 20;

/** As defesas do personagem, todas, com o alvo do nível: ele vê também o que já está bom. */
export function defenceReport(
  { level, stats }: Pick<CharacterSnapshot, "level" | "stats">,
  rules: FundamentalsRules,
): DefenceRow[] {
  const rows: DefenceRow[] = [];

  if (stats.life !== undefined || stats.energyShield !== undefined) {
    const value = (stats.life ?? 0) + (stats.energyShield ?? 0);
    const expected = curveAt(rules.pool, level);
    rows.push({
      id: "pool",
      value,
      target: expected === undefined ? undefined : Math.round(expected),
      state:
        expected === undefined || value >= expected
          ? "ok"
          : value < expected * FAR_BELOW
            ? "bad"
            : "low",
    });
  }

  const cap = rules.resistances.elementalCap;

  for (const id of ["fire", "cold", "lightning"] as const) {
    const value = stats[`${id}Resist`];

    if (value === undefined) {
      continue;
    }

    rows.push({
      id,
      value,
      target: cap,
      state: value >= cap ? "ok" : cap - value >= RES_GAP ? "bad" : "low",
    });
  }

  if (stats.chaosResist !== undefined) {
    const target = chaosTargetAt(rules, level);
    const value = stats.chaosResist;
    rows.push({
      id: "chaos",
      value,
      target,
      state: target === undefined || value >= target ? "ok" : "low",
    });
  }

  // Espírito livre é o que dá para gastar numa aura ou lacaio a mais.
  if (stats.spiritUnreserved !== undefined) {
    rows.push({
      id: "spirit",
      value: stats.spiritUnreserved,
      state:
        stats.spiritUnreserved >= rules.gems.unusedSpiritWarnAt ? "low" : "ok",
    });
  }

  return rows;
}

/** Um mod que o guia procura no lugar, e o que a peça tem dele. */
export interface WantedMod {
  priority: StatPriority;
  /** Os mods da peça que atendem, em inglês (resistência total soma vários). */
  have: string[];
}

/**
 * `empty`: nada no lugar. `replace`: falta a única do guia, a peça é velha demais ou tem quase
 * nada do que ele procura. `improve`: serve, mas dá para melhorar. `good`: pode deixar.
 */
export type GearState = "empty" | "replace" | "improve" | "good";

export interface GearRow extends BaseRow {
  gear: GearState;
  wanted: WantedMod[];
  /** Quantos dos mods procurados a peça tem. */
  matched: number;
  /** Níveis entre o exigido pela peça e o do personagem, quando já é demais. */
  outdatedBy?: number;
}

/** Quantas linhas do guia entram na conta: as de baixo são enfeite. */
const WANTED = 6;
const ORDER: Record<GearState, number> = {
  empty: 0,
  replace: 1,
  improve: 2,
  good: 3,
};

/** Cada lugar do equipamento, do que mais precisa de troca ao que já está bom. */
export function gearReport(
  character: Pick<CharacterSnapshot, "level" | "items" | "stats">,
  bases: readonly BaseItem[],
  guide: SlotRecommendations = {},
  levelingGap = Infinity,
): GearRow[] {
  return baseReport(character, bases, guide)
    .map((row): GearRow => {
      const lines = [...(row.item?.implicits ?? []), ...(row.item?.mods ?? [])];
      const isGuideUnique =
        row.guideUnique !== undefined && row.item?.name === row.guideUnique;
      const wanted = (guide[row.slot]?.priorities ?? [])
        .slice(0, WANTED)
        .map((priority) => ({
          priority,
          have: lines.filter((line) => priorityFor(line, [priority])),
        }));
      const matched = wanted.filter((wish) => wish.have.length > 0).length;
      const outdatedBy = outdated(row, character.level, levelingGap);
      return {
        ...row,
        wanted,
        matched,
        outdatedBy,
        gear: gearState(row, wanted.length, matched, outdatedBy, isGuideUnique),
      };
    })
    .map((row, index) => ({ row, index }))
    .sort(
      (left, right) =>
        ORDER[left.row.gear] - ORDER[right.row.gear] ||
        left.index - right.index,
    )
    .map(({ row }) => row);
}

/** Quantas peças ficam em vermelho: com todas, nenhuma se destacaria. */
const URGENT = 3;
/** Quanto a peça tem do que o guia pede; onde ele quer uma única, a conta de mods não diz nada. */
const share = ({ wanted, matched, guideUnique, item }: GearRow) =>
  wanted.length && !guideUnique && item?.rarity !== "unique"
    ? matched / wanted.length
    : 1;

/** As peças a trocar primeiro: lugar vazio, depois a de menos mods do guia e a mais velha. */
export function urgentSlots(rows: readonly GearRow[]): Set<GearRow["slot"]> {
  return new Set(
    rows
      .filter(({ gear }) => gear === "empty" || gear === "replace")
      .sort(
        (left, right) =>
          ORDER[left.gear] - ORDER[right.gear] ||
          share(left) - share(right) ||
          (right.outdatedBy ?? 0) - (left.outdatedBy ?? 0),
      )
      .slice(0, URGENT)
      .map(({ slot }) => slot),
  );
}

/** Peça da campanha que ficou para trás. Única é escolha, e no cetro só a habilidade importa. */
function outdated(
  { item }: BaseRow,
  level: number,
  gap: number,
): number | undefined {
  if (!item || item.rarity === "unique" || item.requiredLevel === undefined) {
    return undefined;
  }

  if (/\bSceptre\b/.test(item.baseType ?? "")) {
    return undefined;
  }

  const behind = level - item.requiredLevel;
  return behind >= gap ? behind : undefined;
}

function gearState(
  row: BaseRow,
  wanted: number,
  matched: number,
  outdatedBy: number | undefined,
  isGuideUnique: boolean,
): GearState {
  if (!row.item) {
    return "empty";
  }

  if (isGuideUnique) {
    return "good";
  }

  if (row.guideUnique) {
    return "replace";
  }

  // Única que o guia não pede: sem mods para contar, não dá para dizer que é ruim.
  if (row.item.rarity === "unique") {
    return wanted && matched * 2 < wanted ? "improve" : "good";
  }

  if (outdatedBy !== undefined) {
    return "replace";
  }

  if (wanted && matched * 3 < wanted) {
    return "replace";
  }

  if (row.better.length || (wanted && matched * 3 < wanted * 2)) {
    return "improve";
  }

  return "good";
}
