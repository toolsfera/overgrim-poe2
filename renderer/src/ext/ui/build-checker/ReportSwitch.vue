<template>
  <div class="ext-rswitch" role="tablist">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      role="tab"
      class="ext-rswitch__option"
      :aria-selected="option.value === modelValue"
      @click="emit('update:modelValue', option.value)"
    >
      <img :src="widgetImage(`ext-${option.art}`)" alt="" />
      <span class="ext-rswitch__label">
        <strong>{{ option.label }}</strong>
        <small :data-done="option.count === 0">
          <AppIcon name="check" v-if="option.count === 0" />
          {{ option.note }}
        </small>
      </span>
    </button>
  </div>
</template>

<script lang="ts">
export default { name: "ExtReportSwitch" };
</script>

<script setup lang="ts">
import AppIcon from "../components/ui/AppIcon.vue";
import { widgetImage } from "../dock/widget-icons";

/** Os lados do relatório, com o ícone de cada um e quanto falta. */
defineProps<{
  modelValue: string;
  options: ReadonlyArray<{
    value: string;
    label: string;
    note: string;
    /** Quanto falta; 0 é "em dia". Sem número, a nota só explica o que há dentro. */
    count?: number;
    art: "bases" | "gems" | "impact";
  }>;
}>();
const emit = defineEmits<{
  (event: "update:modelValue", value: string): void;
}>();
</script>

<style scoped>
.ext-rswitch {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--ext-space-2);
}
.ext-rswitch__option {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  min-width: 0;
  padding: var(--ext-space-3) var(--ext-space-4);
  border: 0;
  border-radius: var(--ext-radius) var(--ext-radius) 0 0;
  background: var(--ext-well);
  color: var(--ext-muted);
  text-align: start;
}
.ext-rswitch__option img {
  flex: none;
  width: 2rem;
  height: 2rem;
  object-fit: contain;
}
/* O nome e quanto falta na mesma linha; sem espaço, um embaixo do outro. */
.ext-rswitch__label {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--ext-space-3);
  min-width: 0;
}
.ext-rswitch__option strong {
  overflow-wrap: anywhere;
  font: normal 1.0625rem var(--ext-font-display);
}
.ext-rswitch__option small {
  overflow-wrap: anywhere;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-rswitch__option small[data-done="true"] {
  color: var(--ext-verdict-run);
}
.ext-rswitch__option:hover {
  background: var(--ext-hover);
  color: var(--ext-ink);
}
.ext-rswitch__option[aria-selected="false"] > img {
  opacity: var(--ext-dim);
}
.ext-rswitch__option[aria-selected="true"] {
  background: var(--ext-report-surface);
  box-shadow: inset 0 2px 0 var(--ext-gold);
  color: var(--ext-gold);
}
@container (max-width: 48rem) {
  .ext-rswitch__option {
    gap: var(--ext-space-1);
    padding: var(--ext-space-2);
  }
  .ext-rswitch__option img {
    width: 1.5rem;
    height: 1.5rem;
  }
}
@container (max-width: 29rem) {
  .ext-rswitch__option img {
    display: none;
  }
}
</style>
