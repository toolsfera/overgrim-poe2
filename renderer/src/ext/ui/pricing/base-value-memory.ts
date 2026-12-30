import { valueTrend, type ValueLevel } from "../../core/crafting/base-value";

/**
 * Lembra a última avaliação de cada peça (base + nível do item) para dizer, a cada
 * Ctrl+E durante o crafting, se o último mod melhorou ou piorou o item.
 */
export interface ValueSnapshot {
  mods: number;
  build: ValueLevel;
  market: ValueLevel;
}

export interface ValueChange {
  build: -1 | 0 | 1;
  market: -1 | 0 | 1;
  /** Mods a mais (positivo) ou a menos desde a última vez. */
  mods: number;
}

const MAX_REMEMBERED = 20;
const seen = new Map<
  string,
  { snapshot: ValueSnapshot; change?: ValueChange }
>();

export function rememberValue(
  key: string,
  snapshot: ValueSnapshot,
): ValueChange | undefined {
  const before = seen.get(key);

  // Mesmo item sem mudança (Ctrl+E de novo): mantém a última comparação.
  if (before && before.snapshot.mods === snapshot.mods) {
    seen.set(key, { snapshot, change: before.change });
    return before.change;
  }

  const change = before
    ? {
        build: valueTrend(before.snapshot.build, snapshot.build),
        market: valueTrend(before.snapshot.market, snapshot.market),
        mods: snapshot.mods - before.snapshot.mods,
      }
    : undefined;
  seen.delete(key);
  seen.set(key, { snapshot, change });

  if (seen.size > MAX_REMEMBERED) {
    const oldest = seen.keys().next().value;

    if (oldest !== undefined) {
      seen.delete(oldest);
    }
  }

  return change;
}
