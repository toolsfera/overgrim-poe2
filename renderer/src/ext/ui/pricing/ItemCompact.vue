<template>
  <section class="ext-theme ext-compact">
    <ItemDecision :item="item" compact @close="emit('close')" />
    <ItemQuality
      v-if="gear"
      class="ext-compact__mods"
      :item="item"
      embedded
      compact
    />
  </section>
</template>

<script lang="ts">
export default { name: "ExtItemCompact" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { ParsedItem } from "@/parser";
import { snapshotOf } from "../../adapters/ee2-item/snapshot-input";
import ItemDecision from "./ItemDecision.vue";
import ItemQuality from "./ItemQuality.vue";
import { useOrbAdvice } from "./use-orb-advice";

/** O alto do Ctrl+D compacto: o que fazer com a peça e os mods que contam. O preço vem embaixo. */
const props = defineProps<{ item: ParsedItem }>();
const emit = defineEmits<{ (event: "close"): void }>();

/** O mesmo critério da coluna da build na janela completa. */
const gear = computed(() => !!snapshotOf(props.item, 0));
useOrbAdvice(() => props.item);
</script>

<style scoped>
.ext-compact {
  flex: none;
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
}
.ext-compact__mods {
  padding: var(--ext-space-2) var(--ext-space-4) 0;
}
</style>
