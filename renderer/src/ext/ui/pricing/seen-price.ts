import { shallowReactive } from "vue";
import type { ParsedItem } from "@/parser";
import { usePoeninja } from "../../adapters/ee2/prices";
import { listingDivines } from "../../adapters/ee2-data/listing-value";
import type { ValueLevel } from "../../core/crafting/base-value";

/**
 * Preço que o Ctrl+D já achou para um item. O Ctrl+E mostra ele no lugar da estimativa: um
 * anúncio de verdade vale mais que a nossa conta.
 */
export interface SeenPrice {
  divines: number;
  /** Quantos anúncios entraram na conta. */
  listings: number;
  at: number;
}

const MAX_SEEN = 50;
const MAX_AGE_MS = 2 * 60 * 60 * 1000;
/** Os mais baratos: o primeiro sozinho costuma ser isca ou erro. */
const SAMPLE = 5;
const seen = shallowReactive(new Map<string, SeenPrice>());

/** O meio dos anúncios mais baratos. */
export function typicalPrice(prices: readonly number[]): number | undefined {
  const cheapest = [...prices]
    .sort((left, right) => left - right)
    .slice(0, SAMPLE);
  return cheapest[Math.floor((cheapest.length - 1) / 2)];
}

export function rememberSeenPrice(
  item: ParsedItem,
  listings: ReadonlyArray<{ priceAmount: number; priceCurrency: string }>,
): void {
  const prices = listings.flatMap(
    (listing) =>
      listingDivines(listing.priceAmount, listing.priceCurrency) ?? [],
  );
  const divines = typicalPrice(prices);

  if (divines === undefined) {
    return;
  }

  seen.delete(item.rawText);
  seen.set(item.rawText, {
    divines,
    listings: Math.min(prices.length, SAMPLE),
    at: Date.now(),
  });

  if (seen.size > MAX_SEEN) {
    seen.delete(seen.keys().next().value!);
  }
}

export function seenPrice(item: ParsedItem): SeenPrice | undefined {
  const price = seen.get(item.rawText);
  return price && Date.now() - price.at < MAX_AGE_MS ? price : undefined;
}

/** Em exaltados: abaixo disto não paga o trabalho de anunciar; acima, vale guardar. */
const WORTH_CHECKING_EX = 5;
const WORTH_KEEPING_EX = 25;

export function priceLevel(divines: number): ValueLevel | undefined {
  const exalted = usePoeninja().findPriceByQuery({
    ns: "ITEM",
    name: "Exalted Orb",
  })?.primaryValue;

  if (!exalted) {
    return undefined;
  }

  const value = divines / exalted;

  if (value >= WORTH_KEEPING_EX) {
    return "keep";
  }

  return value >= WORTH_CHECKING_EX ? "maybe" : "low";
}
