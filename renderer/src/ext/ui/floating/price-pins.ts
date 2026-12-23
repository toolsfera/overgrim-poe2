import { offerUndo } from "../toast/toast-store";
import { computed } from "vue";
import {
  GEM_NS_NAMES,
  ITEM_BY_REF,
  ITEM_BY_TRANSLATED,
  ITEM_NS_NAMES,
  UNIQUE_NS_NAMES,
  type BaseType,
} from "@/assets/data";
import {
  normalizeSearchText,
  searchTerms,
} from "../../core/crafting/guide-search";
import { useToolStorage } from "../../adapters/host/tool-storage";

/** Item guardado no "Preço rápido": some da lista só quando a pessoa tira. */
export interface PricePin {
  ns: "ITEM" | "GEM" | "UNIQUE";
  ref: string;
}

const MAX_PINS = 12;
const MAX_FOUND = 8;
/** Lidos na hora: os dados trocam estas funções quando o idioma carrega. */
const NAMES = {
  UNIQUE: () => UNIQUE_NS_NAMES(),
  ITEM: () => ITEM_NS_NAMES(),
  GEM: () => GEM_NS_NAMES(),
};
type Namespace = PricePin["ns"];

const saved = useToolStorage<PricePin[]>("price-pins", []);

export interface PinnedItem extends PricePin {
  info: BaseType;
}
export const pricePins = computed((): PinnedItem[] =>
  (Array.isArray(saved.value) ? saved.value : []).flatMap((pin) => {
    const info = ITEM_BY_REF(pin.ns, pin.ref)?.[0];
    return info ? [{ ...pin, info }] : [];
  }),
);

const same = (a: PricePin, b: PricePin) => a.ns === b.ns && a.ref === b.ref;
export function addPricePin({ namespace, refName }: BaseType): void {
  const pin: PricePin = { ns: namespace as Namespace, ref: refName };
  saved.value = [
    pin,
    ...(saved.value ?? []).filter((other) => !same(other, pin)),
  ].slice(0, MAX_PINS);
}
export function removePricePin(pin: PricePin): void {
  const before = saved.value;
  saved.value = (before ?? []).filter((other) => !same(other, pin));
  offerUndo("price", () => (saved.value = before));
}
export function clearPricePins(): void {
  const before = saved.value;
  saved.value = [];
  offerUndo("prices", () => (saved.value = before));
}

/**
 * Únicos, gemas, bases e moedas numa busca só, em qualquer parte do nome. Quem começa com o que
 * foi digitado vem antes; no empate, o nome mais curto.
 */
export function findPriceable(query: string): BaseType[] {
  const terms = searchTerms(query);
  if (!terms.length) return [];
  const start = terms.join(" ");
  const found: Array<{ ns: Namespace; name: string; rank: number }> = [];
  for (const ns of ["ITEM", "UNIQUE", "GEM"] as const) {
    for (const name of NAMES[ns]()) {
      const text = normalizeSearchText(name);
      if (!terms.every((term) => text.includes(term))) continue;
      found.push({ ns, name, rank: text.startsWith(start) ? 0 : 1 });
    }
  }
  const seen = new Set<string>();
  return found
    .sort((a, b) => a.rank - b.rank || a.name.length - b.name.length)
    .flatMap(({ ns, name }) => ITEM_BY_TRANSLATED(ns, name)?.[0] ?? [])
    .filter((info) => {
      const key = `${info.namespace}:${info.refName}`;
      return seen.has(key) ? false : seen.add(key);
    })
    .slice(0, MAX_FOUND);
}
