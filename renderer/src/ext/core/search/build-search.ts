import type { SlotRecommendations } from "../build-plan/slot-priorities";
import type { StatText } from "./builder";
import {
  buildSearch,
  escapeRegex,
  numberAtLeast,
  statFragment,
} from "./game-search";

const ELEMENTAL = [
  "#% to Fire Resistance",
  "#% to Cold Resistance",
  "#% to Lightning Resistance",
];
const RESISTANCES = [...ELEMENTAL, "#% to Chaos Resistance"];
/** Está em quase todo raro: só conta com valor bom, e depois dos mods próprios da build. */
const COMMON = new Set(["# to maximum Life", "# to maximum Mana"]);
/** Do quarto lugar em diante o guia pede atributos e sobras, que acenderiam tudo. */
const LAST_RANK = 3;

export interface BuildSearchInput {
  slots: SlotRecommendations;
  level: number;
  /** Valor bom de cada stat no fim do jogo; os outros valem com qualquer número. */
  goodValues: ReadonlyMap<string, number>;
  resolve: (ref: string) => StatText | undefined;
  maxLength: number;
}

/** Nível em que um valor "bom" de fim de jogo já é o esperado. */
const FULL_LEVEL = 60;
const LOWEST_SHARE = 0.4;
const LONG_FRAGMENT = 45;

/** A palavra que as linhas de resistência têm em comum, no idioma do jogo. */
function sharedWord(texts: string[]): string | undefined {
  const [first = [], ...rest] = texts.map((text) =>
    text.toLowerCase().split(/\s+/),
  );
  return first
    .filter((word) => word.length >= 5 && !word.includes("#"))
    .find((word) => rest.every((words) => words.includes(word)));
}

/**
 * Busca do jogo que acende as peças com pelo menos um mod que o guia põe entre os três
 * primeiros de algum lugar, até o limite da caixa. O que é próprio da build vem antes.
 */
export function buildItemSearch(input: BuildSearchInput): string {
  const { slots, level, goodValues, resolve, maxLength } = input;
  const best = new Map<string, { rank: number; slots: number }>();
  let wantsResistance = false;

  for (const slot of Object.values(slots)) {
    for (const { template, rank } of slot?.priorities ?? []) {
      if (rank > LAST_RANK) {
        continue;
      }

      if (
        RESISTANCES.includes(template) ||
        /^#% (total|to all Elemental)\b.*Resistances?$/.test(template)
      ) {
        wantsResistance = true;
        continue;
      }

      const seen = best.get(template);
      best.set(template, {
        rank: Math.min(rank, seen?.rank ?? rank),
        slots: (seen?.slots ?? 0) + 1,
      });
    }
  }

  const share = Math.min(1, Math.max(LOWEST_SHARE, level / FULL_LEVEL));
  const minimum = (ref: string) => {
    const min = Math.round((goodValues.get(ref) ?? 0) * share);
    // "Pelo menos 1" é qualquer valor: só gastaria espaço na caixa.
    return min > 1 ? min : undefined;
  };
  const fragments = [...best]
    .sort(
      ([left, leftScore], [right, rightScore]) =>
        Number(COMMON.has(left)) - Number(COMMON.has(right)) ||
        leftScore.rank - rightScore.rank ||
        rightScore.slots - leftScore.slots,
    )
    .map(([ref]) => {
      const stat = resolve(ref);
      return stat && statFragment(stat.text, stat.others, minimum(ref));
    });

  if (wantsResistance) {
    // Uma linha só para todas: quatro trechos parecidos tomariam a caixa inteira.
    const word = sharedWord(
      ELEMENTAL.flatMap((ref) => resolve(ref)?.text ?? []),
    );
    const min = minimum(ELEMENTAL[0]);

    if (word && min) {
      fragments.push(`${numberAtLeast(min)}%.*${escapeRegex(word)}`);
    }
  }

  // Um trecho comprido tira o lugar de dois mods: só entra se sobrar espaço.
  const long = (fragment?: string) => (fragment?.length ?? 0) > LONG_FRAGMENT;
  fragments.sort((left, right) => Number(long(left)) - Number(long(right)));

  let text = "";
  const include: string[] = [];

  for (const fragment of fragments) {
    if (!fragment || include.includes(fragment)) {
      continue;
    }

    const next = buildSearch({ include: [...include, fragment], mode: "any" });

    // Um trecho longo não cabe, mas um mais curto adiante ainda pode caber.
    if (next.length > maxLength) {
      continue;
    }

    include.push(fragment);
    text = next;
  }

  return text;
}
