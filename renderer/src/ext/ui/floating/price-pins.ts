import { offerUndo } from "../toast/toast-store";
import { computed } from "vue";
import { ITEM_BY_REF, ITEMS_ITERATOR, type BaseType } from "@/assets/data";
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

/** As moedas que mais se troca, para a janela ter preço à vista antes de qualquer busca. */
const MAIN_CURRENCIES = [
  "Divine Orb",
  "Chaos Orb",
  "Orb of Annulment",
  "Vaal Orb",
  "Perfect Jeweller's Orb",
  "Gemcutter's Prism",
];
export const mainCurrencies = (): BaseType[] =>
  MAIN_CURRENCIES.flatMap((ref) => ITEM_BY_REF("ITEM", ref)?.[0] ?? []);

const same = (left: PricePin, right: PricePin) =>
  left.ns === right.ns && left.ref === right.ref;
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

/** Os nomes já prontos para a busca. Refeito quando o idioma dos dados troca o iterador. */
let index: { from: unknown; rows: Array<{ info: BaseType; names: string[] }> };

function priceable() {
  if (index?.from === ITEMS_ITERATOR) {
    return index.rows;
  }

  const items = new Map<string, BaseType>();

  for (const namespace of ["ITEM", "UNIQUE", "GEM"] satisfies Namespace[]) {
    for (const info of ITEMS_ITERATOR(`": "${namespace}"`)) {
      const key = `${namespace}:${info.refName}`;

      if (!items.has(key)) {
        items.set(key, info);
      }
    }
  }

  const rows = [...items.values()].map((info) => ({
    info,
    names: [info.name, info.refName].map(normalizeSearchText),
  }));
  index = { from: ITEMS_ITERATOR, rows };
  return rows;
}

/**
 * Únicos, gemas, bases e moedas numa busca só, em qualquer parte do nome no idioma do jogo ou do
 * nome em inglês, que é o dos sites e guias. Quem começa com o que foi digitado vem antes; no
 * empate, o nome mais curto.
 */
export function findPriceable(query: string): BaseType[] {
  const terms = searchTerms(query);

  if (!terms.length) {
    return [];
  }

  const start = terms.join(" ");
  return priceable()
    .flatMap(({ info, names }) => {
      const hits = names.filter((name) => terms.every((t) => name.includes(t)));

      if (!hits.length) {
        return [];
      }

      return [
        { info, rank: hits.some((hit) => hit.startsWith(start)) ? 0 : 1 },
      ];
    })
    .sort(
      (left, right) =>
        left.rank - right.rank ||
        left.info.name.length - right.info.name.length,
    )
    .slice(0, MAX_FOUND)
    .map(({ info }) => info);
}
