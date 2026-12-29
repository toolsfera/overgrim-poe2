<template>
  <AppButton
    small
    :variant="label ? 'primary' : 'ghost'"
    :icon-only="!label"
    icon="buy"
    class="ext-buy"
    :label="label ?? t('trade_dialog.buy', { name })"
    :hint="t('trade_dialog.buy', { name })"
    @click.stop="openTradeDialog({ kind, ref: item, itemLevel })"
  />
</template>

<script lang="ts">
export default { name: "ExtBuyButton" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { BuyKind } from "../../core/trade/buy-query";
import { AppButton } from "../components";
import { useExtI18n } from "../i18n";
import { describeTarget, openTradeDialog } from "./trade-store";

/** Carrinho ao lado do que dá para comprar: abre os anúncios por cima, sem sair da janela. */
const props = withDefaults(
  defineProps<{
    /** Nome em inglês do item. */
    item: string;
    kind?: BuyKind;
    itemLevel?: number;
    /** Com texto, vira botão comum; sem, só o ícone. */
    label?: string;
  }>(),
  { kind: "item", itemLevel: undefined, label: undefined },
);
const { t } = useExtI18n();
const name = computed(
  () => describeTarget({ kind: props.kind, ref: props.item }).name,
);
</script>

<style scoped>
/* O carrinho é pequeno: o clique vale também na folga em volta. */
.ext-buy {
  position: relative;
}
.ext-buy::after {
  position: absolute;
  inset: calc(-1 * var(--ext-space-1));
  content: "";
}
</style>
