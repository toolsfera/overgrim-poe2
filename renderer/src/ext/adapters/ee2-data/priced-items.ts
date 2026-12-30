import { usePoeninja } from "@/web/background/Prices";
import type { PricedItem } from "../../core/loot-filter/market-protection";

interface Overview {
  itemOverviews: Array<{
    type: string;
    lines: Array<{ name: string; variant?: string; primaryValue: number }>;
  }>;
}

/** Tudo o que tem preço na liga, em divines, do mais caro ao mais barato. */
export function parsePricedItems(json: string): PricedItem[] {
  const { itemOverviews } = JSON.parse(json) as Overview;
  return itemOverviews
    .flatMap(({ type, lines }) =>
      lines.flatMap(({ name, variant, primaryValue }): PricedItem[] => {
        if (!(primaryValue > 0)) {
          return [];
        }

        if (!type.startsWith("Unique")) {
          return [{ name, divine: primaryValue }];
        }

        // Sem a base não há como reconhecer o único no chão.
        return variant ? [{ name, base: variant, divine: primaryValue }] : [];
      }),
    )
    .sort((left, right) => right.divine - left.divine);
}

let cached: { json: string; items: PricedItem[] } | undefined;

export interface LeaguePrices {
  league: string;
  items: PricedItem[];
  at: number;
}

/** Os preços carregados agora, de que liga e de quando são; `null` enquanto não chegaram. */
export function pricedItems(): LeaguePrices | null {
  const overview = usePoeninja().overview.value;

  if (!overview) {
    return null;
  }

  if (cached?.json !== overview.json) {
    try {
      cached = {
        json: overview.json,
        items: parsePricedItems(overview.json),
      };
    } catch (error) {
      console.warn("priced items", error);
      return null;
    }
  }

  return { league: overview.league, items: cached.items, at: overview.at };
}
