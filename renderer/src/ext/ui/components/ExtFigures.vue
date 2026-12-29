<template>
  <ul class="ext-figures">
    <li
      v-for="figure in figures"
      :key="figure.label"
      :data-tone="figure.tone"
      :title="figure.hint"
    >
      <strong
        ><slot :figure="figure">{{ figure.value }}</slot
        ><small v-if="figure.total !== undefined"
          >/{{ figure.total }}</small
        ></strong
      >
      <span>{{ figure.label }}</span>
    </li>
  </ul>
</template>

<script lang="ts">
export interface Figure {
  label: string;
  value: string | number;
  /** Vira "3/28". */
  total?: string | number;
  tone?: "good" | "caution" | "bad";
  hint?: string;
}
</script>

<script setup lang="ts">
/** Poucos números que contam a história, grandes e lado a lado. */
defineProps<{ figures: readonly Figure[] }>();
</script>

<style scoped>
.ext-figures {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-3) var(--ext-space-5);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-figures li {
  display: grid;
  align-content: start;
  gap: var(--ext-space-1);
}
.ext-figures strong {
  color: var(--ext-ink);
  font: normal var(--ext-text-hero) / 1 var(--ext-font-display);
  font-variant-numeric: tabular-nums;
}
.ext-figures [data-tone="good"] strong {
  color: var(--ext-verdict-run);
}
.ext-figures [data-tone="caution"] strong {
  color: var(--ext-verdict-caution);
}
.ext-figures [data-tone="bad"] strong {
  color: var(--ext-verdict-skip);
}
.ext-figures small,
.ext-figures span {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
</style>
