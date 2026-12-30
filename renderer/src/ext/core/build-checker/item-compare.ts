import { priorityFor, pseudoKind } from "../build-plan/slot-priorities";
import {
  parseStatPriority,
  type StatPriority,
} from "../build-plan/stat-priority";

/**
 * Esta peça contra a que o personagem usa no mesmo lugar: quanto de cada stat que o
 * guia pede cada uma dá, e se vale trocar. Sem guia, compara o básico de defesa.
 */
export interface CompareMod {
  /** Linha em inglês: a ref do EE2 (`+#% to Fire Resistance`) ou o texto do PoB. */
  text: string;
  /** Valor já lido (o EE2 dá no item); sem ele, sai dos números do texto. */
  value?: number;
}

export interface CompareRow {
  priority: StatPriority;
  current: number;
  candidate: number;
  weight: number;
  contribution: number;
}

export type CompareVerdict = "better" | "even" | "worse";

export interface ItemComparison {
  /** Uma linha por stat comparado, inclusive os que nenhuma das duas tem. */
  rows: CompareRow[];
  verdict: CompareVerdict;
  /** Stats que sobem e que descem com a troca. */
  gains: number;
  losses: number;
  /** Soma ponderada das contribuições relativas. */
  score: number;
  /** Soma dos pesos dos stats em que ao menos uma peça tem valor. */
  maxWeight: number;
  /** Margem de empate (`maxWeight * evenMargin`). */
  margin: number;
  evenMargin: number;
}

/** Sem "Stat Priority" do guia, o que toda build quer de uma peça. */
export const DEFAULT_PRIORITIES: readonly StatPriority[] = [
  "Pseudo +#% total Resistance",
  "# to maximum Life",
  "# to maximum Energy Shield",
  "# to Spirit",
].map((text, i) => parseStatPriority(i + 1, text));

/** Margem (fração do peso do que dá para comparar) para a troca não ser "empate". */
const EVEN_MARGIN = 0.15;

/** "+(10-20)% to X" vira 15; "Adds 2 to 5 X" vira 3,5; senão o primeiro número. */
export function lineValue(text: string): number {
  const plain = text.replace(
    /\((-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)\)/g,
    (_, match: string, found: string) =>
      String((Number(match) + Number(found)) / 2),
  );
  const numbers = [...plain.matchAll(/-?\d+(?:\.\d+)?/g)].map((match) =>
    Number(match[0]),
  );

  if (!numbers.length) {
    return 0;
  }

  if (/\d\s+to\s+-?\d/.test(plain) && numbers.length >= 2) {
    return (numbers[0] + numbers[1]) / 2;
  }

  return numbers[0];
}

/** "Fire and Cold Resistances", "Strength and Dexterity": o valor vale para os dois. */
const TWO_STATS =
  /\b(?:Fire|Cold|Lightning|Chaos) and (?:Fire|Cold|Lightning|Chaos) Resistances\b|\b(?:Strength|Dexterity|Intelligence) and (?:Strength|Dexterity|Intelligence)\b/i;

/** Quanto uma linha soma num pseudo: "all Elemental Resistances" conta 3 vezes. */
function pseudoWeight(text: string): number {
  if (/\ball (?:Elemental Resistances|Attributes)\b/i.test(text)) {
    return 3;
  }

  return TWO_STATS.test(text) ? 2 : 1;
}

/** Quanto do stat pedido as linhas somam. */
export function statTotal(
  mods: readonly CompareMod[],
  priority: StatPriority,
): number {
  let total = 0;

  for (const mod of mods) {
    if (!priorityFor(mod.text, [priority])) {
      continue;
    }

    const value = mod.value ?? lineValue(mod.text);
    total += pseudoKind(priority) ? value * pseudoWeight(mod.text) : value;
  }

  return Math.round(total * 10) / 10;
}

export function compareItems(
  candidate: readonly CompareMod[],
  current: readonly CompareMod[],
  priorities: readonly StatPriority[],
): ItemComparison {
  const list = priorities.length ? priorities : DEFAULT_PRIORITIES;
  const rows: CompareRow[] = list.map((priority, index) => ({
    priority,
    current: statTotal(current, priority),
    candidate: statTotal(candidate, priority),
    weight: list.length - index,
    contribution: 0,
  }));

  // Peso pela posição na lista: o nº 1 do guia pesa mais.
  let score = 0;
  let weights = 0;
  let gains = 0;
  let losses = 0;
  rows.forEach((row) => {
    // Nenhuma das duas tem: não diz nada, e pode nem existir nesta base (bloqueio num foco).
    if (!row.current && !row.candidate) {
      return;
    }

    weights += row.weight;
    const top = Math.max(Math.abs(row.current), Math.abs(row.candidate));
    const relative = (row.candidate - row.current) / top;
    const contribution = row.weight * relative;
    row.contribution = Math.round(contribution * 100) / 100;
    score += contribution;

    if (relative > 0) {
      gains++;
    } else if (relative < 0) {
      losses++;
    }
  });
  const margin = weights * EVEN_MARGIN;
  const verdict: CompareVerdict =
    score > margin ? "better" : score < -margin ? "worse" : "even";
  return {
    rows,
    verdict,
    gains,
    losses,
    score: Math.round(score * 100) / 100,
    maxWeight: weights,
    margin: Math.round(margin * 100) / 100,
    evenMargin: EVEN_MARGIN,
  };
}

/** Com dois lugares (anéis), a troca é pela peça em que esta mais ganha. */
export function bestReplacement<T>(
  candidate: readonly CompareMod[],
  equipped: ReadonlyArray<{ item: T; mods: readonly CompareMod[] }>,
  priorities: readonly StatPriority[],
): { item: T; comparison: ItemComparison } | undefined {
  const order: Record<CompareVerdict, number> = {
    better: 2,
    even: 1,
    worse: 0,
  };
  let best: { item: T; comparison: ItemComparison } | undefined;

  for (const slot of equipped) {
    const comparison = compareItems(candidate, slot.mods, priorities);

    if (
      !best ||
      order[comparison.verdict] > order[best.comparison.verdict] ||
      (order[comparison.verdict] === order[best.comparison.verdict] &&
        comparison.gains - comparison.losses >
          best.comparison.gains - best.comparison.losses)
    ) {
      best = { item: slot.item, comparison };
    }
  }

  return best;
}

/** Um lugar em que a peça cabe; sem `item`, está vazio. */
export interface ReplaceSlot<T> {
  item?: T;
  mods: readonly CompareMod[];
}

/** Onde a peça estava: no corpo (e em qual lugar, se der para saber) ou fora dele. */
export type Whereabouts = { worn: true; index?: number } | { worn: false };

const modKey = ({ text, value }: CompareMod) =>
  `${text
    .replace(/[+-]?(?:\d+(?:\.\d+)?|#)/g, "#")
    .toLowerCase()} ${Math.round((value ?? lineValue(text)) * 10) / 10}`;

/** As duas listas são da mesma peça? O PoB pode faltar com uma linha ou outra. */
export function sameMods(
  left: readonly CompareMod[],
  right: readonly CompareMod[],
): boolean {
  const known = new Set(right.map(modKey));
  const hits = left.filter((mod) => known.has(modKey(mod))).length;
  return hits >= 2 && hits >= 0.8 * Math.max(left.length, right.length);
}

export interface Replacement {
  index: number;
  /** É uma das peças que o personagem usa. */
  worn: boolean;
  /** Lugar em que a build diz que está esta peça, mas ela não está no corpo. */
  outdated: number;
  /** `undefined`: a peça do lugar já saiu e não se sabe qual entrou. */
  comparison?: ItemComparison;
}

/**
 * De qual lugar esta peça tira a outra. Se é uma das que o personagem já usa, é o lugar dela;
 * depois vale o vazio e, por fim, a peça em que esta mais ganha. `picked` é a escolha do jogador.
 */
export function chooseReplacement<T>(
  candidate: readonly CompareMod[],
  slots: ReadonlyArray<ReplaceSlot<T>>,
  priorities: readonly StatPriority[],
  picked = -1,
  where?: Whereabouts,
): Replacement | undefined {
  if (!slots.length) {
    return undefined;
  }

  const match = slots.findIndex(
    (slot) => slot.item && sameMods(candidate, slot.mods),
  );
  const outdated = where?.worn === false ? match : -1;
  const own = where?.worn
    ? (where.index ?? Math.max(match, 0))
    : outdated < 0
      ? match
      : -1;
  let index = slots[picked] && picked !== outdated ? picked : own;

  if (index < 0) {
    index = slots.findIndex((slot) => !slot.item);
  }

  if (index < 0) {
    const best = bestReplacement(
      candidate,
      slots.flatMap((slot, item) =>
        item === outdated ? [] : { item, mods: slot.mods },
      ),
      priorities,
    );
    index = best?.item ?? outdated;
  }

  return {
    index,
    worn: own >= 0 && own === index,
    outdated,
    comparison:
      index === outdated
        ? undefined
        : compareItems(candidate, slots[index].mods, priorities),
  };
}
