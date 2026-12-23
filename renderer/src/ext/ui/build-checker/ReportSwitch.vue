<template>
  <div class="ext-rswitch" role="tablist">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      role="tab"
      class="ext-rswitch__option"
      :aria-selected="option.value === modelValue"
      :style="{ '--art': `var(--ext-banner-${BANNER[option.art]})` }"
      @click="emit('update:modelValue', option.value)"
    >
      <img :src="widgetImage(`ext-${option.art}`)" alt="" />
      <span>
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

/** Os lados do relatório, com a arte de cada um e quanto falta. */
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
const BANNER = { bases: "bases", gems: "gems", impact: "upgrade" } as const;
const { t } = useExtI18n();
const emit = defineEmits<{ (e: "update:modelValue", value: string): void }>();
</script>

<style scoped>
.ext-rswitch {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  gap: var(--ext-space-3);
}
.ext-rswitch__option {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  overflow: hidden;
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  color: var(--ext-ink);
  text-align: start;
}
.ext-rswitch__option::before {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--art) right center / cover no-repeat;
  mask-image: linear-gradient(to right, transparent 45%, #000 85%);
  opacity: 0.25;
  content: "";
}
.ext-rswitch__option img {
  width: 3.5rem;
  height: 3.5rem;
  object-fit: contain;
}
.ext-rswitch__option > span:not(.ext-rswitch__go) {
  display: grid;
  gap: 2px;
}
.ext-rswitch__go {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  margin-inline-start: auto;
  color: var(--ext-muted);
  font-family: var(--ext-font-display);
}
/* Três lados numa janela estreita: só a seta, para o texto não ser cortado. */
@container (max-width: 60rem) {
  .ext-rswitch__go > span {
    display: none;
  }
}
.ext-rswitch__option:hover .ext-rswitch__go {
  color: var(--ext-gold);
}
.ext-rswitch__option strong {
  font: normal 1.25rem var(--ext-font-display);
}
.ext-rswitch__option small {
  font-size: 0.875rem;
}
.ext-rswitch__option small[data-done="true"] {
  color: var(--ext-verdict-run);
}
.ext-rswitch__option:hover {
  border-color: var(--ext-gold);
}
.ext-rswitch__option[aria-selected="true"] {
  border-color: var(--ext-line);
  background: var(--ext-panel-raised);
  box-shadow: inset 0 -3px 0 var(--ext-gold);
  color: var(--ext-ink);
}
.ext-rswitch__option[aria-selected="true"] strong {
  color: var(--ext-gold);
}
.ext-rswitch__option[aria-selected="true"]::before {
  opacity: 0.85;
}
</style>
