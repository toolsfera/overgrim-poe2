<template>
  <!-- O overlay fechado não recebe o mouse: XpGameButtons põe um botão sobre cada `data-tick`. -->
  <span class="ext-glevel">
    <i :data-tick="down" :data-off="!down || undefined">−</i>
    <strong>{{ known ? level : "?" }}</strong>
    <i :data-tick="canRaise" :data-off="!canRaise || undefined">+</i>
  </span>
</template>

<script lang="ts">
export default { name: "ExtGameLevel" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { MAX_CHARACTER_LEVEL } from "../../core/shared/level-range";

/** O nível durante o jogo, com − e + clicáveis. */
const props = defineProps<{ level: number; known: boolean }>();
const step = (value: number) => {
  const next = props.level + value;
  return next >= 1 && next <= MAX_CHARACTER_LEVEL
    ? JSON.stringify(["level", value])
    : undefined;
};
const down = computed(() => step(-1));
const canRaise = computed(() => step(1));
</script>

<style scoped>
.ext-glevel {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
}
.ext-glevel strong {
  color: var(--ext-ink);
  font: inherit;
  font-variant-numeric: tabular-nums;
}
.ext-glevel i {
  display: grid;
  width: 1.125rem;
  height: 1.125rem;
  place-items: center;
  color: var(--ext-muted);
  font-size: 1.125em;
  font-style: normal;
  line-height: 1;
}
.ext-glevel i[data-off] {
  opacity: var(--ext-dim);
}
</style>
