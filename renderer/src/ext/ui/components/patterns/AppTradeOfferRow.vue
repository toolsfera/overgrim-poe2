<template>
  <div class="ext-offer">
    <AppItemSlot size="2.5rem" :image="image" :icon="icon" />
    <span class="ext-offer__text">
      <strong :data-unique="unique || undefined">{{ name }}</strong>
      <small v-for="line in lines" :key="line">{{ line }}</small>
    </span>
    <span v-if="$slots.buy" class="ext-offer__buy"><slot name="buy" /></span>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { IconName } from "../../icons/icons";
import AppItemSlot from "../ui/AppItemSlot.vue";

/** Um item que dá para comprar ou fazer: arte, nome e, presos na ponta da linha, preço e carrinho. */
const props = withDefaults(
  defineProps<{
    name: string;
    image?: string;
    icon?: IconName;
    /** Uma linha para cada; as vazias somem. */
    note?: readonly string[];
    unique?: boolean;
  }>(),
  { image: undefined, icon: undefined, note: () => [] },
);
const lines = computed(() => props.note.filter(Boolean));
</script>

<style scoped>
.ext-offer {
  display: flex;
  align-items: stretch;
  gap: var(--ext-space-2);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  overflow: hidden;
}
.ext-offer > .ext-slot {
  align-self: center;
  margin: var(--ext-space-1);
  border-color: transparent;
  background: none;
  box-shadow: none;
}
.ext-offer__text {
  flex: 1;
  align-self: center;
  min-width: 0;
  padding-block: var(--ext-space-1);
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.ext-offer strong {
  display: block;
  color: var(--ext-ink);
  font-weight: normal;
}
.ext-offer strong[data-unique] {
  color: var(--ext-rarity-unique);
}
.ext-offer small {
  display: block;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
/* Preço e carrinho são uma coisa só: a ponta da linha, na altura toda, e ela inteira é o botão. */
.ext-offer__buy {
  position: relative;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: flex-end;
  gap: var(--ext-space-1);
  min-width: 2.5rem;
  padding: 0 var(--ext-space-2);
  background: color-mix(in srgb, var(--ext-ink) 6%, transparent);
}
.ext-offer__buy:has(:deep(.ext-buy)):hover {
  background: var(--ext-selected);
}
.ext-offer__buy :deep(.ext-buy) {
  position: static;
}
.ext-offer__buy :deep(.ext-buy)::after {
  position: absolute;
  inset: 0;
  content: "";
}
</style>
