import {
  buildGaps,
  reasonsFor,
  type BuildForFit,
} from "../build-checker/build-fit";
import { compareItems, type CompareMod } from "../build-checker/item-compare";
import { priorityFor, statTemplate } from "../build-plan/slot-priorities";
import { addPool, type PoolMod } from "./add-pool";
import type { AffixSide, DiagnosisItem } from "./item-diagnosis";
import type { ModTierData } from "./mod-tiers";

/**
 * Vale trabalhar uma peça inacabada? Enche os espaços livres com os mods que mais
 * ajudam a build, num tier médio, e compara com a peça em uso. É o caso favorável: o
 * orbe põe um mod aleatório, por isso o resultado leva junto quantos tipos ajudam.
 */
export type PotentialLevel = "high" | "some" | "low";

export interface ItemPotential {
  level: PotentialLevel;
  /** Espaços livres, contando a peça como rara. */
  open: number;
  /** Tipos de mod que podem entrar e quantos deles ajudam a build. */
  total: number;
  useful: number;
  /** Os mods que encheriam os espaços (texto em inglês do PoB). */
  added: string[];
  /** Com eles, passa a peça em uso. Sem peça em uso, `undefined`. */
  beats?: boolean;
}

export interface PotentialInput {
  item: DiagnosisItem;
  build: BuildForFit;
  tiers: ModTierData;
  /** Mods desta peça e da que está em uso no mesmo lugar (se houver). */
  candidate: readonly CompareMod[];
  current?: readonly CompareMod[];
}

const RARE_AFFIXES = 3;
/** Um terço dos tipos ajudando já é uma boa chance por orbe. */
const GOOD_ODDS = 1 / 3;
/** Sem peça para comparar, quantos mods úteis fazem uma peça boa. */
const GOOD_USEFUL = 4;
const LAST_RANK = 99;

/** `undefined` = pronta, sem como craftar ou sem dados para dizer. */
export function itemPotential({
  item,
  build,
  tiers,
  candidate,
  current,
}: PotentialInput): ItemPotential | undefined {
  const { base, itemLevel, rarity, mods } = item;

  if (rarity !== "normal" && rarity !== "magic" && rarity !== "rare") {
    return undefined;
  }

  if (item.corrupted || item.mirrored || item.sanctified) {
    return undefined;
  }

  // Mod sem lado conhecido: não dá para saber quantos espaços sobram.
  if (!base || !itemLevel || mods.some((mod) => !mod.gen)) {
    return undefined;
  }

  const gaps = buildGaps(build);
  const helps = (text: string) => reasonsFor(text, gaps, build).length > 0;
  const rank = (mod: PoolMod) =>
    priorityFor(mod.text, build.priorities ?? [])?.rank ?? LAST_RANK;
  // O jogo não repete um mod; o grupo falta quando o tier não foi reconhecido.
  const present = new Set(mods.flatMap((mod) => mod.refs.map(statTemplate)));
  const taken = new Set(mods.flatMap((mod) => (mod.group ? [mod.group] : [])));

  let open = 0;
  let total = 0;
  let useful = 0;
  const added: PoolMod[] = [];

  for (const side of ["prefix", "suffix"] satisfies AffixSide[]) {
    const free = RARE_AFFIXES - mods.filter((mod) => mod.gen === side).length;

    if (free <= 0) {
      continue;
    }

    const pool = addPool(tiers, base, itemLevel, side, taken, helps);

    if (!pool) {
      return undefined;
    }

    const fresh = pool.useful.filter(
      (mod) => !present.has(statTemplate(mod.text)),
    );
    open += free;
    total += pool.total - (pool.useful.length - fresh.length);
    useful += fresh.length;
    added.push(
      ...fresh.sort((left, right) => rank(left) - rank(right)).slice(0, free),
    );
  }

  if (!open) {
    return undefined;
  }

  const beats =
    current &&
    compareItems(
      [...candidate, ...added.map((mod) => ({ text: mod.typical }))],
      current,
      build.priorities ?? [],
    ).verdict === "better";
  const kept = mods.filter((mod) => mod.refs.some(helps)).length;
  const worthIt = beats ?? kept + added.length >= GOOD_USEFUL;
  const level = !worthIt
    ? "low"
    : useful / Math.max(total, 1) >= GOOD_ODDS
      ? "high"
      : "some";
  return {
    level,
    open,
    total,
    useful,
    added: added.map((mod) => mod.typical),
    beats,
  };
}
