<template>
  <div class="ext-stages" role="tablist" :aria-label="label">
    <button
      v-for="stage in stages"
      :key="stage.value"
      type="button"
      role="tab"
      class="ext-stages__stage"
      :aria-selected="stage.value === modelValue"
      :data-off="stage.off || undefined"
      :title="stage.hint"
      @click="emit('update:modelValue', stage.value)"
    >
      <strong>
        {{ stage.label }}
        <AppIcon v-if="stage.icon" :name="stage.icon" />
      </strong>
      <small v-if="stage.note">{{ stage.note }}</small>
      <span
        v-if="stage.progress !== undefined"
        class="ext-stages__bar"
        :data-done="stage.progress === 1 || undefined"
        aria-hidden="true"
        ><span :style="{ width: `${stage.progress * 100}%` }"
      /></span>
    </button>
  </div>
</template>

<script lang="ts">
import type { IconName } from "../../icons/icons";

export interface Stage {
  value: number;
  label: string;
  /** O nome do capítulo ou quanto já foi feito. */
  note?: string;
  icon?: IconName;
  hint?: string;
  /** De 0 a 1. */
  progress?: number;
  /** Ainda não se chegou aqui. */
  off?: boolean;
}
</script>

<script setup lang="ts">
import AppIcon from "../ui/AppIcon.vue";

/** As etapas de um caminho numa fileira só, como capítulos: os atos da campanha e os da história. */
defineProps<{
  stages: readonly Stage[];
  modelValue: number;
  label: string;
}>();
const emit = defineEmits<{
  (event: "update:modelValue", value: number): void;
}>();
</script>

<style scoped>
.ext-stages {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr));
  gap: var(--ext-space-2);
}
.ext-stages__stage {
  display: grid;
  align-content: center;
  gap: var(--ext-space-1);
  min-width: 0;
  padding: var(--ext-space-2) var(--ext-space-3);
  border: 1px solid transparent;
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
  color: var(--ext-muted);
  text-align: start;
}
.ext-stages__stage:hover {
  border-color: var(--ext-edge-on);
  color: var(--ext-ink);
}
.ext-stages__stage[aria-selected="true"] {
  border-color: var(--ext-gold);
  background: var(--ext-selected);
  color: var(--ext-ink);
}
.ext-stages__stage[data-off]:not(:hover, [aria-selected="true"]) {
  opacity: var(--ext-dim);
}
.ext-stages strong {
  font: normal var(--ext-text-lg) var(--ext-font-display);
}
.ext-stages__stage[aria-selected="true"] strong {
  color: var(--ext-gold);
}
.ext-stages small {
  overflow: hidden;
  font-size: var(--ext-text-xs);
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ext-stages__bar {
  height: 4px;
  background: var(--ext-field);
}
.ext-stages__bar > span {
  display: block;
  height: 100%;
  background: var(--ext-gold);
}
.ext-stages__bar[data-done] > span {
  background: var(--ext-verdict-run);
}
</style>
