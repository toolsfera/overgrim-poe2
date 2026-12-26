<template>
  <p
    v-if="price"
    class="ext-theme ext-typical"
    :title="t('compact.price_hint')"
  >
    <strong><i>≈</i> {{ priceText(price.divines) }}</strong>
    <span>{{
      t("compact.price_from", { n: price.listings }, price.listings)
    }}</span>
  </p>
  <ExtButton
    v-else-if="!searching"
    variant="primary"
    :label="t('compact.search')"
    @click="emit('search')"
  />
</template>

<script lang="ts">
export default { name: "ExtCompactPrice" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { ParsedItem } from "@/parser";
import { ExtButton } from "../components";
import { useExtI18n } from "../i18n";
import { seenPrice } from "./seen-price";
import { usePriceText } from "./use-price-text";

/** O preço que os anúncios dão, ou o botão que vai buscá-los. Nunca a estimativa. */
const props = defineProps<{ item: ParsedItem; searching: boolean }>();
const emit = defineEmits<{ (e: "search"): void }>();
const { t } = useExtI18n();
const priceText = usePriceText();
const price = computed(() => seenPrice(props.item));
</script>

<style scoped>
.ext-typical {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-3);
  margin: 0;
  cursor: help;
}
.ext-typical strong {
  color: var(--ext-ink);
  font: normal var(--ext-text-hero) var(--ext-font-display);
  font-variant-numeric: tabular-nums;
}
/* A fonte de título não tem este sinal. */
.ext-typical i {
  font:
    normal 1em system-ui,
    sans-serif;
}
.ext-typical span {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
</style>
