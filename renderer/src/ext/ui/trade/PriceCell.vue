<template>
  <span class="ext-pcell">
    <PriceTag v-if="price" :divines="price" />
    <span v-else-if="!quiet" class="ext-pcell__none">{{
      t("trade_dialog.no_price")
    }}</span>
    <BuyButton :item="item" :kind="kind" />
  </span>
</template>

<script lang="ts">
export default { name: "ExtPriceCell" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { usePoeninja } from "../../adapters/ee2/prices";
import type { BuyKind } from "../../core/trade/buy-query";
import { priceByName } from "../../adapters/ee2-data/known-uniques";
import { useExtI18n } from "../i18n";
import PriceTag from "../pricing/PriceTag.vue";
import BuyButton from "./BuyButton.vue";

/** Última coluna de toda tabela com coisa que se compra: o preço e o carrinho, à direita. */
const props = withDefaults(
  defineProps<{
    /** Nome em inglês do item. */
    item: string;
    kind?: BuyKind;
    /** Preço já calculado por quem usa (o ranking pesa os anúncios). */
    divines?: number;
    /** O poe.ninja não acompanha este tipo de coisa: não repete "sem preço" em cada linha. */
    quiet?: boolean;
  }>(),
  { kind: "item", divines: undefined },
);
const { t } = useExtI18n();
usePoeninja().queuePricesFetch();

const NAMESPACE = { item: "ITEM", gem: "GEM", unique: "UNIQUE" } as const;
const price = computed(() => {
  if (props.divines !== undefined) {
    return props.divines;
  }

  return props.kind === "base"
    ? undefined
    : priceByName(NAMESPACE[props.kind], props.item);
});
</script>

<style scoped>
.ext-pcell {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--ext-space-1);
  white-space: nowrap;
}
.ext-pcell__none {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
</style>
