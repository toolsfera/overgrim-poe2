import {
  FieldError,
  asObject,
  optionalNumber,
  optionalString,
  readJson,
  requiredNumber,
  requiredOneOf,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";
import type { Result } from "neverthrow";

/**
 * Ranking dos itens únicos pelo mercado.
 *
 * O critério principal é o preço de troca. O número de anúncios mede a liquidez:
 * um preço com poucos anúncios pesa menos, porque não dá para confiar que alguém
 * paga aquilo. Não há sinal de uso em builds: a API de builds do poe.ninja não é
 * aberta a terceiros, então "o que a comunidade valoriza" aqui é o que ela compra.
 */

export const MARKET_TYPES = [
  "UniqueWeapons",
  "UniqueArmours",
  "UniqueAccessories",
  "UniqueFlasks",
  "UniqueCharms",
  "UniqueJewels",
  "UniqueSanctumRelics",
  "UniqueTablets",
] as const;
export type MarketType = (typeof MARKET_TYPES)[number];

export type UniqueCategory =
  | "weapon"
  | "armour"
  | "accessory"
  | "flask"
  | "charm"
  | "jewel"
  | "relic"
  | "tablet";

const CATEGORY_BY_TYPE: Record<MarketType, UniqueCategory> = {
  UniqueWeapons: "weapon",
  UniqueArmours: "armour",
  UniqueAccessories: "accessory",
  UniqueFlasks: "flask",
  UniqueCharms: "charm",
  UniqueJewels: "jewel",
  UniqueSanctumRelics: "relic",
  UniqueTablets: "tablet",
};

/** Uma linha de preço: um único numa base (e variante, quando há). */
export interface MarketLine {
  name: string;
  base: string;
  type: MarketType;
  /** Preço em divine. */
  divine: number;
  listings: number;
  variant?: string;
  corrupted?: boolean;
  level?: number;
  /** Variação do preço em 7 dias, em %. */
  change7d?: number;
}

export interface MarketSnapshot {
  league: string;
  fetchedAt: string;
  /** Quantas unidades de cada moeda valem 1 divine. */
  rates: Record<string, number>;
  lines: MarketLine[];
}

/** Um único que existe no jogo, com as bases em que pode cair. */
export interface KnownUnique {
  name: string;
  bases: string[];
}

export type UniqueTier = "S" | "A" | "B" | "C" | "D";

export interface RankingRules {
  /** A partir de quantos anúncios o preço vale por inteiro. */
  reliableListings: number;
  /** Quanto do preço conta com zero anúncios (0 a 1). */
  reliabilityFloor: number;
  /** Preço ajustado mínimo, em divine, de cada tier; o resto é D. */
  tiers: Array<{ tier: Exclude<UniqueTier, "D">; minDivine: number }>;
  /** Preço ajustado, em divine, a partir do qual vale anunciar no trade. */
  tradeMinDivine: number;
  /** Abaixo do trade e acima disto, vale conferir o preço antes de desfazer. */
  checkMinDivine: number;
}

export const DEFAULT_RANKING_RULES: RankingRules = {
  reliableListings: 10,
  reliabilityFloor: 0.4,
  tiers: [
    { tier: "S", minDivine: 50 },
    { tier: "A", minDivine: 5 },
    { tier: "B", minDivine: 1 },
    { tier: "C", minDivine: 0.1 },
  ],
  tradeMinDivine: 0.1,
  checkMinDivine: 0.02,
};

export interface RankedUnique {
  /** Posição, começando em 1. */
  rank: number;
  name: string;
  category: UniqueCategory;
  tier: UniqueTier;
  /** Linha usada como preço de referência. */
  reference: MarketLine;
  /** Preço de referência em divine (ao vivo, quando houver). */
  divine: number;
  /** Preço depois do desconto por pouca liquidez; é o que ordena. */
  adjusted: number;
  /** Anúncios somando todas as bases e variantes. */
  listings: number;
  /** Poucos anúncios: o preço pode não se sustentar. */
  thin: boolean;
  /** O preço veio da atualização ao vivo, não do retrato embutido. */
  live: boolean;
  /** As outras linhas (bases, variantes, corrompidos), da mais cara à mais barata. */
  others: MarketLine[];
}

export interface UniqueRanking {
  ranked: RankedUnique[];
  /** Únicos do jogo sem nenhum anúncio no retrato. */
  unpriced: KnownUnique[];
}

/** Preço ao vivo de um único numa base, em divine. */
export type LivePrice = (name: string, base: string) => number | undefined;

/**
 * A linha de referência é a não corrompida com mais anúncios: é o item que
 * alguém de fato encontra à venda. Corrompidos só quando não há outra.
 */
export function referenceLine(lines: MarketLine[]): MarketLine {
  const clean = lines.filter((line) => !line.corrupted);
  const pool = clean.length ? clean : lines;
  return pool.reduce((best, line) =>
    line.listings > best.listings ||
    (line.listings === best.listings && line.divine > best.divine)
      ? line
      : best,
  );
}

export function liquidityFactor(listings: number, rules: RankingRules): number {
  const reliability = Math.min(1, listings / rules.reliableListings);
  return rules.reliabilityFloor + (1 - rules.reliabilityFloor) * reliability;
}

export function tierFor(adjusted: number, rules: RankingRules): UniqueTier {
  for (const { tier, minDivine } of rules.tiers) {
    if (adjusted >= minDivine) {
      return tier;
    }
  }

  return "D";
}

export function rankUniques(
  snapshot: Pick<MarketSnapshot, "lines">,
  known: KnownUnique[],
  rules: RankingRules = DEFAULT_RANKING_RULES,
  livePrice?: LivePrice,
): UniqueRanking {
  const byName = new Map<string, MarketLine[]>();

  for (const line of snapshot.lines) {
    const group = byName.get(line.name);

    if (group) {
      group.push(line);
    } else {
      byName.set(line.name, [line]);
    }
  }

  const entries: Array<Omit<RankedUnique, "rank">> = [];

  for (const [name, lines] of byName) {
    const reference = referenceLine(lines);
    const live = livePrice?.(name, reference.base);
    const divine = live !== undefined && live > 0 ? live : reference.divine;
    const listings = lines.reduce((sum, line) => sum + line.listings, 0);
    const adjusted = divine * liquidityFactor(listings, rules);
    entries.push({
      name,
      category: CATEGORY_BY_TYPE[reference.type],
      tier: tierFor(adjusted, rules),
      reference,
      divine,
      adjusted,
      listings,
      thin: listings < rules.reliableListings,
      live: divine !== reference.divine,
      others: lines
        .filter((line) => line !== reference)
        .sort((left, right) => right.divine - left.divine),
    });
  }

  entries.sort(
    (left, right) =>
      right.adjusted - left.adjusted ||
      right.listings - left.listings ||
      left.name.localeCompare(right.name),
  );

  return {
    ranked: entries.map((entry, i) => ({ ...entry, rank: i + 1 })),
    unpriced: known
      .filter((unique) => !byName.has(unique.name))
      .sort((left, right) => left.name.localeCompare(right.name)),
  };
}

/** Faixa de valor de um único para decidir o destino (trade, conferir ou desfazer). */
export function uniqueValue(
  adjusted: number,
  rules: RankingRules = DEFAULT_RANKING_RULES,
): "high" | "medium" | "low" {
  if (adjusted >= rules.tradeMinDivine) {
    return "high";
  }

  if (adjusted >= rules.checkMinDivine) {
    return "medium";
  }

  return "low";
}

export interface UniqueMatch {
  entry: RankedUnique;
  /** A linha da mesma base (e estado de corrupção), quando o mercado tem uma. */
  line?: MarketLine;
  /** Preço ajustado do item em mãos: o da linha dele, ou o de referência. */
  adjusted: number;
}

/** Acha um único no ranking pelo nome e, se der, a linha exata da base dele. */
export function findInRanking(
  ranking: UniqueRanking,
  item: { name: string; base: string; corrupted: boolean },
  rules: RankingRules = DEFAULT_RANKING_RULES,
): UniqueMatch | undefined {
  const entry = ranking.ranked.find((unique) => unique.name === item.name);

  if (!entry) {
    return undefined;
  }

  const lines = [entry.reference, ...entry.others].filter(
    (line) => line.base === item.base,
  );
  const line =
    lines.find((line) => Boolean(line.corrupted) === item.corrupted) ??
    (item.corrupted ? undefined : lines[0]);

  if (!line || line === entry.reference) {
    return { entry, line, adjusted: entry.adjusted };
  }

  return {
    entry,
    line,
    adjusted: line.divine * liquidityFactor(line.listings, rules),
  };
}

/** Preço para mostrar: em divine a partir de 1, em exalted abaixo disso. */
export function displayPrice(
  divine: number,
  rates: Record<string, number>,
): { amount: number; currency: "divine" | "exalted" } {
  const exalted = rates.exalted;

  if (divine >= 1 || !exalted) {
    return { amount: divine, currency: "divine" };
  }

  return { amount: divine * exalted, currency: "exalted" };
}

export function parseMarketSnapshot(
  json: string,
): Result<MarketSnapshot, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");
    const rates = asObject(root.rates ?? {}, "$.rates");

    for (const key of Object.keys(rates)) {
      requiredNumber(rates, key, "$.rates");
    }

    if (!Array.isArray(root.lines)) {
      throw new FieldError("$.lines", "array");
    }

    return {
      league: requiredString(root, "league", "$"),
      fetchedAt: requiredString(root, "fetchedAt", "$"),
      rates: rates as Record<string, number>,
      lines: root.lines.map((item, i) => readLine(item, `$.lines[${i}]`)),
    };
  });
}

function readLine(raw: unknown, path: string): MarketLine {
  const obj = asObject(raw, path);
  const line: MarketLine = {
    name: requiredString(obj, "name", path),
    base: requiredString(obj, "base", path),
    type: requiredOneOf(obj, "type", path, MARKET_TYPES),
    divine: requiredNumber(obj, "divine", path),
    listings: requiredNumber(obj, "listings", path),
  };
  const variant = optionalString(obj, "variant", path);

  if (variant) {
    line.variant = variant;
  }

  if (obj.corrupted === true) {
    line.corrupted = true;
  }

  const level = optionalNumber(obj, "level", path);

  if (level) {
    line.level = level;
  }

  const change7d = optionalNumber(obj, "change7d", path);

  if (change7d !== undefined) {
    line.change7d = change7d;
  }

  return line;
}
