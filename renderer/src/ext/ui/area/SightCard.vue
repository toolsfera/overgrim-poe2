<template>
  <aside class="ext-theme ext-appear ext-scard" :style="place">
    <img :src="chip.icon" alt="" />
    <div>
      <small>{{ chip.kind }}</small>
      <strong>{{ chip.name }}</strong>
      <p v-if="chip.gain" class="ext-scard__gain">{{ chip.gain }}</p>
      <p v-if="chip.hint">
        <span>{{ t("area_card.where") }}</span> {{ chip.hint }}
      </p>
      <small>{{ chip.stateText }}</small>
    </div>
  </aside>
</template>

<script lang="ts">
export default { name: "ExtSightCard" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { useExtI18n } from "../i18n";
import type { SightChip } from "./sight-chips";

/** O que está sob o mouse na faixa: um chefe, baú ou lugar da área, ou o ganho de experiência. */
const props = defineProps<{
  chip: Pick<
    SightChip,
    "icon" | "kind" | "name" | "gain" | "hint" | "stateText"
  >;
  at: DOMRect;
}>();
const { t } = useExtI18n();

const WIDTH = 352;
const GAP = 8;
const place = computed(() => ({
  width: `${WIDTH}px`,
  left: `${Math.max(GAP, Math.min(props.at.left, window.innerWidth - WIDTH - GAP))}px`,
  bottom: `${window.innerHeight - props.at.top + GAP}px`,
}));
</script>

<style scoped>
.ext-scard {
  position: fixed;
  z-index: 60;
  display: flex;
  box-sizing: border-box;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  box-shadow: var(--ext-shadow);
  pointer-events: none;
}
.ext-scard > img {
  width: 4rem;
  height: 4rem;
  object-fit: contain;
}
.ext-scard > div {
  display: grid;
  flex: 1;
  gap: var(--ext-space-1);
  align-content: start;
  min-width: 0;
}
.ext-scard strong {
  color: var(--ext-gold);
  font: normal 1.125rem/1.25 var(--ext-font-display);
}
.ext-scard p {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.4;
}
.ext-scard p > span,
.ext-scard small {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-scard .ext-scard__gain {
  color: var(--ext-verdict-run);
}
</style>
