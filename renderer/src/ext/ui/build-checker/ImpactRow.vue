<template>
  <component
    :is="pick ? 'button' : 'div'"
    :type="pick ? 'button' : undefined"
    class="ext-impact-row"
    :class="{ 'ext-chip': pick }"
    :data-pick="pick || undefined"
    :data-tone="tone"
    :aria-pressed="pick ? picked : undefined"
  >
    <span class="ext-impact-row__art"><slot name="art" /></span>
    <span class="ext-impact-row__name">
      <slot />
      <small v-if="sub">{{ sub }}</small>
    </span>
    <span v-if="$slots.tags" class="ext-impact-row__tags"
      ><slot name="tags"
    /></span>
    <!-- O número diz tudo; a barra só deixa comparar de relance. -->
    <span
      v-if="gain !== undefined"
      class="ext-impact-row__bar"
      aria-hidden="true"
    >
      <span
        v-if="changes(gain)"
        :data-loss="gain < 0 || undefined"
        :style="{ width: `${width}%` }"
      />
    </span>
    <span
      class="ext-impact-row__gain"
      :data-zero="gain === undefined || !changes(gain) || undefined"
      >{{
        gain === undefined
          ? ""
          : changes(gain)
            ? gainText(gain)
            : t("build_checker.impact.no_damage")
      }}</span
    >
    <span class="ext-impact-row__end"><slot name="end" /></span>
  </component>
</template>

<script lang="ts">
export default { name: "ExtImpactRow" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { changes } from "../../core/build-checker/impact";
import { useExtI18n } from "../i18n";
import { useGainText } from "./impact-text";

/** Uma linha de ganho: arte, nome, barra e porcentagem, sempre nas mesmas colunas. */
const props = defineProps<{
  /** Ganho em %; sem ele, a linha é só uma opção. */
  gain?: number;
  /** O maior da lista: a barra cheia. */
  max: number;
  /** Nome em inglês, embaixo. */
  sub?: string;
  /** A linha inteira é um botão. */
  pick?: boolean;
  picked?: boolean;
  /** `top`: entre os que mais rendem. `weak`: ocupa lugar sem render. `idle`: não muda nada. */
  tone?: "top" | "weak" | "idle";
}>();
const { t } = useExtI18n();
const gainText = useGainText();
/** Ganho pequeno ainda aparece como um traço. */
const MIN_WIDTH = 2;
const width = computed(() =>
  Math.max(
    MIN_WIDTH,
    Math.min(100, (Math.abs(props.gain ?? 0) / (props.max || 1)) * 100),
  ),
);
</script>

<style scoped>
.ext-impact-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto 16% 4.25rem auto;
  align-items: center;
  gap: var(--ext-space-2);
  width: 100%;
  min-height: 3rem;
  padding: var(--ext-space-1) var(--ext-space-2);
  border-radius: var(--ext-radius);
  line-height: 1.25;
  text-align: start;
}
.ext-impact-row.ext-chip {
  border: var(--ext-report-hairline);
  background: transparent;
}
.ext-impact-row.ext-chip:hover {
  background: var(--ext-hover);
}
.ext-impact-row[data-tone="top"],
.ext-impact-row.ext-chip[data-tone="top"] {
  background: color-mix(in srgb, var(--ext-verdict-run) 8%, transparent);
}
.ext-impact-row[data-tone="top"] .ext-impact-row__gain {
  color: var(--ext-verdict-run);
}
.ext-impact-row.ext-chip[data-tone="weak"] {
  background: color-mix(in srgb, var(--ext-verdict-caution) 5%, transparent);
}
.ext-impact-row.ext-chip[aria-pressed="true"] {
  box-shadow: none;
  border-color: color-mix(
    in srgb,
    color-mix(in srgb, var(--ext-gold) 45%, var(--ext-line)),
    transparent
  );
  background: var(--ext-selected);
}
.ext-impact-row[data-tone="idle"]:not(:hover, [aria-pressed="true"]) {
  opacity: var(--ext-dim);
}
.ext-impact-row__art {
  grid-column: 1;
  display: flex;
}
.ext-impact-row__art :deep(img) {
  width: 2rem;
  height: 2rem;
  object-fit: contain;
}
.ext-impact-row__name {
  grid-column: 2;
  min-width: 0;
  overflow-wrap: anywhere;
}
.ext-impact-row__name small {
  display: block;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-impact-row__tags {
  grid-column: 3;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--ext-space-1);
}
.ext-impact-row__bar {
  grid-column: 4;
  height: 6px;
  border-radius: 0 3px 3px 0;
  background: var(--ext-field);
}
.ext-impact-row__bar > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--ext-field-line);
}
.ext-impact-row[data-tone="top"] .ext-impact-row__bar > span {
  background: var(--ext-verdict-run);
}
.ext-impact-row .ext-impact-row__bar > [data-loss] {
  background: var(--ext-verdict-skip);
}
.ext-impact-row__gain {
  grid-column: 5;
  color: var(--ext-ink);
  font-size: var(--ext-text-lg);
  font-variant-numeric: tabular-nums;
  text-align: end;
}
.ext-impact-row__gain[data-zero] {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-impact-row__end {
  grid-column: 6;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--ext-space-2);
}
/* Janela estreita: a barra desce para a linha de baixo, e o nome fica com a largura. */
@container impact (max-width: 34rem) {
  .ext-impact-row {
    grid-template-columns: auto minmax(0, 1fr) auto 4.25rem auto;
  }
  .ext-impact-row__bar {
    grid-row: 2;
    grid-column: 2 / -1;
  }
  .ext-impact-row__gain {
    grid-column: 4;
  }
  .ext-impact-row__end {
    grid-column: 5;
  }
}
</style>
