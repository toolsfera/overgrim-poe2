import type { Result } from "neverthrow";
import {
  FieldError,
  asObject,
  optionalNumber,
  readJson,
  requiredNumber,
  requiredOneOf,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";

/**
 * Tiers de mods por tipo de peça: quantos existem, o nível de item que cada um pede
 * e onde o mod do item está nessa escada. Dados gerados do Path of Building do PoE 2
 * (src/ext/dev/game-data/build-crafting-data.mjs).
 */

/** Um stat do mod, pelo id de trade, com a faixa do valor no tier. */
export interface TierStat {
  hash: number;
  min?: number;
  max?: number;
}

export interface TierMod {
  id: string;
  gen: "prefix" | "suffix";
  group: string;
  /** Nível mínimo do item para o tier rolar. */
  level: number;
  stats: TierStat[];
  /** Texto em inglês, como o PoB guarda. */
  text: string;
  /** Pesos por tag: vale o primeiro `weightKey` que a peça tem. */
  weightKey: string[];
  weightVal: number[];
}

export interface ModTierData {
  /** Base pelo nome em inglês → tipo e tags. */
  bases: Record<string, { type: string; tags: string[] }>;
  mods: TierMod[];
}

/** Peso do mod numa peça com estas tags (0 = não rola). */
export function spawnWeight(mod: TierMod, tags: ReadonlySet<string>): number {
  for (let i = 0; i < mod.weightKey.length; i++) {
    if (tags.has(mod.weightKey[i])) {
      return mod.weightVal[i] ?? 0;
    }
  }

  return 0;
}

function sameHashes(
  left: readonly number[],
  right: readonly number[],
): boolean {
  if (left.length !== right.length) {
    return false;
  }

  const set = new Set(left);
  return right.every((hash) => set.has(hash));
}

/**
 * Os tiers que podem rolar nesta peça para um mod (mesmo tipo de afixo e mesmos
 * stats), do melhor para o pior: o primeiro é o T1 do jogo.
 */
export function tierLadder(
  data: ModTierData,
  mod: { gen: "prefix" | "suffix"; hashes: number[] },
  tags: ReadonlySet<string>,
): TierMod[] {
  return data.mods
    .filter(
      (tierMod) =>
        tierMod.gen === mod.gen &&
        sameHashes(
          tierMod.stats.map((stat) => stat.hash),
          mod.hashes,
        ) &&
        spawnWeight(tierMod, tags) > 0,
    )
    .sort(
      (left, right) =>
        right.level - left.level ||
        (right.stats[0]?.max ?? 0) - (left.stats[0]?.max ?? 0),
    );
}

export interface RolledMod {
  /** Id de trade do stat de `value`/`min`/`max` (mods com dois stats). */
  hash?: number;
  /** Tier que o jogo informa (cópia avançada, Ctrl+Alt+C). */
  gameTier?: number;
  /** Valor rolado do primeiro stat, como o EE2 o lê. */
  value?: number;
  /** Faixa do tier, quando o jogo a mostra. */
  min?: number;
  max?: number;
}

export interface TierReport {
  /** Quantos tiers existem nesta peça. */
  total: number;
  /** Posição do mod (1 = melhor), se deu para achar. */
  rank?: number;
  /** Melhor tier que o nível do item permite. */
  bestRankAtLevel?: number;
  /** Nível de item que o tier logo acima do atual pede. */
  nextLevel?: number;
  /** O melhor tier da peça, para mostrar a faixa. */
  best: TierMod;
  /** O tier do mod (quando achado), para a faixa e o roll. */
  current?: TierMod;
  /** Onde o valor caiu dentro da faixa do tier: 0 a 1. */
  rollQuality?: number;
}

/** O stat do tier que corresponde ao valor rolado. */
function statOf(tier: TierMod, rolled: RolledMod): TierStat | undefined {
  return (
    (rolled.hash !== undefined
      ? tier.stats.find((stat) => stat.hash === rolled.hash)
      : undefined) ?? tier.stats[0]
  );
}

function approx(left: number, right: number): boolean {
  return Math.abs(left - right) < 0.01 + Math.abs(right) * 0.001;
}

/** Acha o tier do mod: pela faixa mostrada, pelo tier do jogo ou pelo valor. */
function findRank(ladder: TierMod[], rolled: RolledMod): number | undefined {
  if (rolled.min !== undefined && rolled.max !== undefined) {
    const i = ladder.findIndex((t) => {
      const stat = statOf(t, rolled);
      return (
        stat?.min !== undefined &&
        stat.max !== undefined &&
        approx(Math.abs(stat.min), Math.abs(rolled.min!)) &&
        approx(Math.abs(stat.max), Math.abs(rolled.max!))
      );
    });

    if (i >= 0) {
      return i + 1;
    }
  }

  if (
    rolled.gameTier !== undefined &&
    rolled.gameTier >= 1 &&
    rolled.gameTier <= ladder.length
  ) {
    return rolled.gameTier;
  }

  if (rolled.value !== undefined) {
    const value = Math.abs(rolled.value);
    const i = ladder.findIndex((t) => {
      const stat = statOf(t, rolled);

      if (stat?.min === undefined || stat.max === undefined) {
        return false;
      }

      const low = Math.min(Math.abs(stat.min), Math.abs(stat.max));
      const high = Math.max(Math.abs(stat.min), Math.abs(stat.max));
      return value >= low && value <= high;
    });

    if (i >= 0) {
      return i + 1;
    }
  }

  return undefined;
}

export function tierReport(
  ladder: TierMod[],
  rolled: RolledMod,
  itemLevel: number | undefined,
): TierReport | undefined {
  if (!ladder.length) {
    return undefined;
  }

  const rank = findRank(ladder, rolled);
  const current = rank ? ladder[rank - 1] : undefined;

  let bestRankAtLevel: number | undefined;

  if (itemLevel !== undefined) {
    const i = ladder.findIndex((t) => t.level <= itemLevel);

    if (i >= 0) {
      bestRankAtLevel = i + 1;
    }
  }

  let rollQuality: number | undefined;
  const stat = current ? statOf(current, rolled) : undefined;

  if (
    rolled.value !== undefined &&
    stat?.min !== undefined &&
    stat.max !== undefined &&
    stat.max !== stat.min
  ) {
    const low = Math.min(Math.abs(stat.min), Math.abs(stat.max));
    const high = Math.max(Math.abs(stat.min), Math.abs(stat.max));
    rollQuality = Math.min(
      1,
      Math.max(0, (Math.abs(rolled.value) - low) / (high - low)),
    );
  }

  return {
    total: ladder.length,
    rank,
    bestRankAtLevel,
    nextLevel: rank && rank > 1 ? ladder[rank - 2].level : undefined,
    best: ladder[0],
    current,
    rollQuality,
  };
}

export function parseModTierData(
  json: string,
): Result<ModTierData, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");
    const basesRaw = asObject(root.bases, "$.bases");
    const bases: ModTierData["bases"] = {};

    for (const [name, value] of Object.entries(basesRaw)) {
      const path = `$.bases["${name}"]`;
      const base = asObject(value, path);
      bases[name] = {
        type: requiredString(base, "type", path),
        tags: stringArray(base.tags, `${path}.tags`),
      };
    }

    if (!Array.isArray(root.mods)) {
      throw new FieldError("$.mods", "array");
    }

    const mods = root.mods.map((mod, i) => readMod(mod, `$.mods[${i}]`));
    return { bases, mods };
  });
}

function stringArray(value: unknown, path: string): string[] {
  if (
    !Array.isArray(value) ||
    value.some((value) => typeof value !== "string")
  ) {
    throw new FieldError(path, "string[]");
  }

  return value as string[];
}

function numberArray(value: unknown, path: string): number[] {
  if (
    !Array.isArray(value) ||
    value.some((value) => typeof value !== "number")
  ) {
    throw new FieldError(path, "number[]");
  }

  return value as number[];
}

export function readTierStats(value: unknown, path: string): TierStat[] {
  if (!Array.isArray(value)) {
    throw new FieldError(path, "array");
  }

  return value.map((raw, i) => {
    const text = `${path}[${i}]`;
    const obj = asObject(raw, text);
    const stat: TierStat = { hash: requiredNumber(obj, "hash", text) };
    const min = optionalNumber(obj, "min", text);
    const max = optionalNumber(obj, "max", text);

    if (min !== undefined) {
      stat.min = min;
    }

    if (max !== undefined) {
      stat.max = max;
    }

    return stat;
  });
}

function readMod(raw: unknown, path: string): TierMod {
  const obj = asObject(raw, path);
  return {
    id: requiredString(obj, "id", path),
    gen: requiredOneOf(obj, "gen", path, ["prefix", "suffix"] as const),
    group: requiredString(obj, "group", path),
    level: requiredNumber(obj, "level", path),
    stats: readTierStats(obj.stats, `${path}.stats`),
    text: requiredString(obj, "text", path),
    weightKey: stringArray(obj.weightKey, `${path}.weightKey`),
    weightVal: numberArray(obj.weightVal, `${path}.weightVal`),
  };
}
