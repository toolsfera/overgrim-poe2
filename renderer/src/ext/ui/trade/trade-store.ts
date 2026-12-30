import { shallowRef } from "vue";
import type { ItemCategory } from "@/parser";
import { buyQuery, type BuyKind } from "../../core/trade/buy-query";
import { itemForTrade } from "../../adapters/ee2-data/skill-base";
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import { defineExtStore } from "../stores/define-ext-store";

/** O que o diálogo de compra mostra: uma coisa pelo nome, ou o próximo upgrade de um lugar. */
export type TradeTarget =
  | {
      kind: BuyKind;
      /** Nome em inglês, que é como os dados se referem à coisa. */
      ref: string;
      itemLevel?: number;
    }
  | { kind: "slot"; category: ItemCategory; title: string };

export const { tradeTarget } = defineExtStore("trade", {
  scope: "league",
  state: () => ({ tradeTarget: shallowRef<TradeTarget>() }),
});

export function openTradeDialog(target: TradeTarget): void {
  tradeTarget.value = target;
}

const NAMESPACE = {
  item: "ITEM",
  base: "ITEM",
  gem: "GEM",
  unique: "UNIQUE",
} as const;

/** Nome, ícone e busca de uma coisa comprada pelo nome. */
export function describeTarget(target: Exclude<TradeTarget, { kind: "slot" }>) {
  const found = itemForTrade(target.ref, NAMESPACE[target.kind]);
  return {
    name: found.name,
    icon: found.icon ?? itemIcon(target.ref),
    query: buyQuery({
      kind: target.kind,
      name: found.trade,
      itemLevel: target.itemLevel,
    }),
  };
}
