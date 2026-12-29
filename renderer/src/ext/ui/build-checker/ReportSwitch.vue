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
          <ExtIcon name="check" v-if="option.count === 0" />
          {{ option.note }}
        </small>
      </span>
      <!-- O lado fechado diz que abre, sem precisar passar o mouse. -->
      <span v-if="option.value !== modelValue" class="ext-rswitch__go">
        <span>{{ t("build_checker.open_side") }}</span>
        <ExtIcon name="arrow-right" />
      </span>
    </button>
  </div>
</template>

<script lang="ts">
export default { name: "ExtReportSwitch" };
</script>

<script setup lang="ts">
import ExtIcon from "../components/ExtIcon.vue";
import { widgetImage } from "../dock/widget-icons";
import { useExtI18n } from "../i18n";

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
const { t } = useExtI18n();
const emit = defineEmits<{ (e: "update:modelValue", value: string): void }>();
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
  gap: var(--ext-space-2);
  min-width: 0;
  overflow: hidden;
  padding: var(--ext-pad-row);
  border: 0;
  border-radius: var(--ext-radius) var(--ext-radius) 0 0;
  background: var(--ext-well);
  color: var(--ext-ink);
  text-align: start;
}
.ext-rswitch__option img {
  flex: none;
  width: 2.5rem;
  height: 2.5rem;
  object-fit: contain;
}
.ext-rswitch__label {
  display: grid;
  flex: 1;
  gap: 2px;
  min-width: 0;
}
.ext-rswitch__go {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: var(--ext-space-1);
  margin-inline-start: auto;
  color: var(--ext-muted);
  font-family: var(--ext-font-display);
  font-size: var(--ext-text-sm);
}
/* Três lados numa janela estreita: primeiro some o texto, depois a seta, evitando sobreposição. */
@container (max-width: 68rem) {
  .ext-rswitch__go > span {
    display: none;
  }
}
@container (max-width: 48rem) {
  .ext-rswitch__option {
    gap: var(--ext-space-1);
    padding: var(--ext-space-2);
  }
  .ext-rswitch__option img {
    width: 1.75rem;
    height: 1.75rem;
  }
  .ext-rswitch__go {
    display: none;
  }
}
@container (max-width: 29rem) {
  .ext-rswitch__option img {
    display: none;
  }
}
.ext-rswitch__option:hover .ext-rswitch__go {
  color: var(--ext-gold);
}
.ext-rswitch__option strong {
  overflow-wrap: anywhere;
  font: normal 1.0625rem var(--ext-font-display);
}
.ext-rswitch__option small {
  overflow-wrap: anywhere;
  font-size: var(--ext-text-xs);
}
.ext-rswitch__option small[data-done="true"] {
  color: var(--ext-verdict-run);
}
.ext-rswitch__option:hover {
  background: var(--ext-hover);
}
.ext-rswitch__option[aria-selected="false"] > :is(img, .ext-rswitch__label) {
  opacity: 0.7;
}
.ext-rswitch__option[aria-selected="true"] {
  background: var(--ext-report-surface);
}
</style>
