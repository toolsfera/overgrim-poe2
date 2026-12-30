<template>
  <span v-if="shown" class="ext-price" :title="full">
    <span>{{ value }}</span>
    <img v-if="icon" :src="icon" :alt="name" />
    <span v-else>{{ name }}</span>
  </span>
</template>

<script lang="ts">
export default { name: "ExtPriceTag" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { usePoeninja } from "../../adapters/ee2/prices";
import { TRADE_TAG_TO_REF } from "@/assets/data";
import { displayPrice } from "../../core/uniques/ranking";
import { itemIcon, localItemName } from "../../adapters/ee2-data/crafting-text";
import { gameLocale } from "../game-names";
import { currencyName, formatNumber, useExtI18n } from "../i18n";

/**
 * Preço com o ícone da orb, que se reconhece mais rápido que o nome. Um anúncio traz `amount` e
 * `currency`; uma estimativa traz só `divines`, mostrada em exaltados abaixo de 1 divino.
 */
const props = defineProps<{
  amount?: number;
  /** Código da moeda no trade ("exalted"). */
  currency?: string;
  divines?: number;
}>();
const { locale } = useExtI18n();
const ninja = usePoeninja();

const shown = computed(() => {
  if (props.amount !== undefined && props.currency) {
    return { amount: props.amount, currency: props.currency };
  }

  if (!props.divines) {
    return undefined;
  }

  const rate = ninja.xchgRate.value;
  return displayPrice(
    props.divines,
    rate && ninja.xchgRateCurrency.value?.id !== "chaos"
      ? { exalted: rate }
      : {},
  );
});
const ref = computed(() => TRADE_TAG_TO_REF.get(shown.value?.currency ?? ""));
const icon = computed(() => ref.value && itemIcon(ref.value));
const name = computed(() =>
  ref.value
    ? localItemName(ref.value)
    : currencyName(shown.value?.currency ?? "", gameLocale()),
);
/** Quanto menor o valor, mais a casa decimal importa. */
const value = computed(() => {
  const amount = shown.value?.amount ?? 0;
  const size = Math.abs(amount);
  const digits = size >= 100 ? 0 : size >= 10 ? 1 : 2;
  const factor = 10 ** digits;
  const rounded = Math.round(amount * factor) / factor;
  // Um preço muito pequeno não vira zero; saldo zerado ou negativo fica como é.
  return formatNumber(
    amount > 0 ? Math.max(rounded, 1 / factor) : rounded,
    locale.value,
  );
});
const full = computed(() => `${value.value} ${name.value}`);
</script>

<style scoped>
.ext-price {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.ext-price img {
  flex: none;
  width: 1.5em;
  height: 1.5em;
  object-fit: contain;
}
</style>
