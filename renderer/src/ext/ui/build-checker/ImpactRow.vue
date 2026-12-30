<template>
  <!-- O número diz tudo; o traço embaixo só deixa comparar de relance. -->
  <div
    class="ext-impact-row"
    :data-tone="tone"
    :style="{ '--bar': changes(gain) && gain > 0 ? `${width}%` : '0%' }"
  >
    <span v-if="$slots.art" class="ext-impact-row__art"
      ><slot name="art"
    /></span>
    <span class="ext-impact-row__name"><slot /> <slot name="tags" /></span>
    <span
      class="ext-impact-row__gain"
      :data-zero="!changes(gain) || undefined"
      :data-loss="(changes(gain) && gain < 0) || undefined"
      >{{
        changes(gain) ? gainText(gain) : t("build_checker.impact.no_damage")
      }}</span
    >
    <span class="ext-impact-row__end"><slot name="end" /></span>
  </div>
</template>

<script lang="ts">
export default { name: "ExtImpactRow" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { changes, type toneAt } from "../../core/build-checker/impact";
import { useExtI18n } from "../i18n";
import { useGainText } from "./impact-text";

/** Uma linha de ganho: arte, nome e porcentagem, com um traço embaixo do tamanho do ganho. */
const props = defineProps<{
  /** Ganho em %. */
  gain: number;
  /** O maior da lista: a barra cheia. */
  max: number;
  /** `top`: entre os que mais rendem. */
  tone?: ReturnType<typeof toneAt>;
}>();
const { t } = useExtI18n();
const gainText = useGainText();
/** Ganho pequeno ainda aparece como um traço. */
const MIN_WIDTH = 2;
const width = computed(() =>
  Math.max(
    MIN_WIDTH,
    Math.min(100, (Math.abs(props.gain) / (props.max || 1)) * 100),
  ),
);
</script>

<style scoped>
.ext-impact-row {
  --tint: var(--ext-muted);
  display: flex;
  align-items: center;
  gap: var(--ext-space-3) var(--ext-space-4);
  min-height: 3.25rem;
  padding: var(--ext-space-2) var(--ext-space-3);
  border-radius: var(--ext-radius);
  /* Um traço fino embaixo compara de relance sem passar por trás do texto. */
  background:
    linear-gradient(var(--tint), var(--tint)) 0 100% / var(--bar) 2px no-repeat,
    var(--ext-well);
  line-height: 1.4;
}
.ext-impact-row[data-tone="top"] {
  --tint: var(--ext-verdict-run);
}
.ext-impact-row__art :deep(img) {
  width: 2rem;
  height: 2rem;
  object-fit: contain;
}
.ext-impact-row__name {
  flex: 1;
  min-width: 0;
  color: var(--ext-ink);
  overflow-wrap: anywhere;
}
.ext-impact-row__name :deep(em) {
  margin-inline-start: var(--ext-space-2);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  font-style: normal;
  white-space: nowrap;
}
.ext-impact-row__name :deep(em[data-guide]) {
  color: var(--ext-verdict-run);
}
.ext-impact-row__gain {
  flex: none;
  min-width: 3.5rem;
  color: var(--ext-ink);
  font-size: var(--ext-text-lg);
  font-variant-numeric: tabular-nums;
  text-align: end;
}
.ext-impact-row[data-tone="top"] .ext-impact-row__gain {
  color: var(--ext-verdict-run);
}
.ext-impact-row__gain[data-loss] {
  color: var(--ext-verdict-skip);
}
.ext-impact-row__gain[data-zero] {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-impact-row__end {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--ext-space-4);
}
</style>
