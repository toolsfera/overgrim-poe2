import { ITEM_BY_REF, ITEMS_ITERATOR } from "@/assets/data";
import { usePoeninja } from "@/web/background/Prices";
import type { KnownUnique, LivePrice } from "../../core/uniques/ranking";

export interface UniqueCatalog {
  /** Todos os únicos do jogo, pelo nome em inglês (o mesmo do mercado). */
  known: KnownUnique[];
  /** Nome no idioma do jogo carregado, pelo nome em inglês. */
  localName: Map<string, string>;
  /** Ícone do jogo, pelo nome em inglês. */
  icon: Map<string, string>;
}

/** Os únicos que o EE2 conhece nos dados do jogo do idioma carregado. */
export function uniqueCatalog(): UniqueCatalog {
  const bases = new Map<string, string[]>();
  const localName = new Map<string, string>();
  const icon = new Map<string, string>();

  for (const item of ITEMS_ITERATOR('": "UNIQUE"')) {
    // Os dados do EE2 têm algumas entradas de único sem nome: não há o que listar.
    if (item.namespace !== "UNIQUE" || !item.unique || !item.refName) {
      continue;
    }

    const list = bases.get(item.refName);

    if (list) {
      list.push(item.unique.base);
    } else {
      bases.set(item.refName, [item.unique.base]);
    }

    if (!localName.has(item.refName)) {
      localName.set(item.refName, item.name);
    }

    if (!icon.has(item.refName) && item.icon?.startsWith("https://")) {
      icon.set(item.refName, item.icon);
    }
  }

  const known = [...bases].map(([name, list]) => ({ name, bases: list }));
  return { known, localName, icon };
}

/**
 * Preço ao vivo pelo proxy do EE2 (o mesmo que o price check usa). Sem dados
 * carregados, devolve `undefined` e o ranking fica com o retrato embutido.
 */
export const liveUniquePrice: LivePrice = (name, base) => {
  const entry = usePoeninja().findPriceByQuery({
    ns: "UNIQUE",
    name,
    variant: base,
  });
  return entry && entry.primaryValue > 0 ? entry.primaryValue : undefined;
};

/**
 * Preço em divines de qualquer coisa pelo nome em inglês. O poe.ninja separa os únicos pela base:
 * vale a primeira que tiver preço.
 */
export function priceByName(
  namespace: "ITEM" | "GEM" | "UNIQUE",
  name: string,
): number | undefined {
  const ninja = usePoeninja();

  // Ler a taxa refaz a conta quando os preços chegam.
  if (!ninja.xchgRate.value) {
    return undefined;
  }

  if (namespace !== "UNIQUE") {
    return ninja.findPriceByQuery({ ns: namespace, name })?.primaryValue;
  }

  for (const item of ITEM_BY_REF("UNIQUE", name) ?? []) {
    const price = item.unique && liveUniquePrice(name, item.unique.base);

    if (price) {
      return price;
    }
  }

  return undefined;
}

/** Nome do único no idioma do jogo carregado; sem tradução, o inglês. */
export function localUniqueName(name: string): string {
  return ITEM_BY_REF("UNIQUE", name)?.[0]?.name ?? name;
}

/** Nome da base no idioma do jogo carregado ("Silk Robe" vira "Traje de Seda"). */
export function localBaseName(base: string): string {
  return ITEM_BY_REF("ITEM", base)?.[0]?.name ?? base;
}
