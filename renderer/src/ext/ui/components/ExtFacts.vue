<template>
  <dl class="ext-facts">
    <template v-for="fact in shown" :key="fact.label">
      <dt>{{ fact.label }}</dt>
      <dd>{{ fact.value }}</dd>
    </template>
  </dl>
</template>

<script setup lang="ts">
import { computed } from "vue";
/** Rótulo e valor, alinhados. O que não tem valor não aparece. */
const props = defineProps<{
  facts: ReadonlyArray<{ label: string; value?: string | number }>;
}>();
const shown = computed(() =>
  props.facts.filter(({ value }) => value !== undefined && value !== ""),
);
</script>

<style scoped>
.ext-facts {
  display: grid;
  grid-template-columns: minmax(5rem, auto) minmax(0, 1fr);
  gap: var(--ext-space-2) var(--ext-space-4);
  margin: 0;
  line-height: 1.45;
}
.ext-facts dt {
  color: var(--ext-muted);
}
.ext-facts dd {
  margin: 0;
  color: var(--ext-ink);
}
</style>
