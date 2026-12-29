/**
 * Buscas simples no trade, para comprar uma coisa pelo nome. Só "comprar imediatamente"
 * (as abas do Mercado), do mais barato: são os anúncios que permitem ir ao refúgio.
 */
export type BuyKind = "item" | "gem" | "unique" | "base";

export interface BuyWhat {
  kind: BuyKind;
  /** Nome que o trade espera. */
  name: string;
  /** Só para base de craft: nível mínimo do item. */
  itemLevel?: number;
}

export function buyQuery({ kind, name, itemLevel }: BuyWhat) {
  const filters: Record<string, unknown> = {};

  if (kind === "unique") {
    filters.rarity = { option: "unique" };
  }

  // Base para craftar: branca, no nível que deixa sair os mods altos.
  if (kind === "base") {
    filters.rarity = { option: "normal" };

    if (itemLevel) {
      filters.ilvl = { min: itemLevel };
    }
  }

  return {
    query: {
      status: { option: "securable" },
      ...(kind === "unique" ? { name } : { type: name }),
      stats: [{ type: "and", filters: [] }],
      filters: Object.keys(filters).length ? { type_filters: { filters } } : {},
    },
    sort: { price: "asc" },
  };
}
