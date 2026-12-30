<template>
  <div v-if="title" class="ext-theme ext-item-title" :data-rarity="rarity">
    <strong class="ext-item-title__name">{{ title.name }}</strong>
    <span v-if="title.base" class="ext-item-title__base">{{ title.base }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { ItemRarity, type ParsedItem } from "@/parser";
import { itemTitle } from "../../adapters/ee2-item/item-title";

/** Nome do item no topo do Ctrl+D, na cor da raridade, com a base embaixo. */
const props = defineProps<{ item: ParsedItem }>();

const RARITY: Partial<Record<ItemRarity, string>> = {
  [ItemRarity.Normal]: "normal",
  [ItemRarity.Magic]: "magic",
  [ItemRarity.Rare]: "rare",
  [ItemRarity.Unique]: "unique",
};
const rarity = computed(() => RARITY[props.item.rarity!]);
const title = computed(() => (rarity.value ? itemTitle(props.item) : null));
</script>

<style scoped>
.ext-item-title {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-1);
  margin-bottom: var(--ext-space-2);
  text-align: center;
  line-height: 1.25;
}
.ext-item-title__name {
  font-family: var(--ext-font-display);
  font-size: 1rem;
  font-weight: normal;
  color: var(--rarity);
}
.ext-item-title__base {
  color: var(--ext-ink);
  font-size: 0.875rem;
}
.ext-item-title[data-rarity="normal"] {
  --rarity: var(--ext-rarity-normal);
}
.ext-item-title[data-rarity="magic"] {
  --rarity: var(--ext-rarity-magic);
}
.ext-item-title[data-rarity="rare"] {
  --rarity: var(--ext-rarity-rare);
}
.ext-item-title[data-rarity="unique"] {
  --rarity: var(--ext-rarity-unique);
}
</style>
