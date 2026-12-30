<template>
  <span v-if="gives">{{ say(gives) }}</span>
  <span v-for="item in items" :key="item" class="ext-gives" :title="item">
    <img :src="itemIcon(item)" alt="" />{{ localItemName(item) }}
  </span>
</template>

<script lang="ts">
export default { name: "ExtObjectiveGives" };
</script>

<script setup lang="ts">
import { itemIcon, localItemName } from "../../adapters/ee2-data/crafting-text";
import type { LocalizedText } from "../../core/waystone/types";
import { useNames } from "./use-endgame-data";

/** O que um objetivo dá: um bônus em texto, itens, ou os dois. */
defineProps<{ gives?: LocalizedText; items?: readonly string[] }>();
const { say } = useNames();
</script>

<style scoped>
.ext-gives {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-gives img {
  flex: none;
  width: 1.75rem;
  height: 1.75rem;
  object-fit: contain;
}
</style>
