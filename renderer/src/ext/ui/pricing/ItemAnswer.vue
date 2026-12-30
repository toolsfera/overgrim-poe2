<template>
  <div class="ext-theme ext-answer" :data-tone="tone" :data-quiet="quiet">
    <h3 class="ext-answer__head">
      <AppIcon :name="ICON[tone]" />
      <span>{{ headline }}</span>
      <span
        v-if="explainBody"
        class="ext-answer__info"
        tabindex="0"
        role="img"
        :data-tooltip-title="explainTitle"
        :title="explainBody"
        :aria-label="explainTitle"
      >
        <AppIcon name="info" />
      </span>
    </h3>
    <ul v-if="pills.length" class="ext-answer__pills">
      <li
        v-for="pill in pills"
        :key="pill.id"
        class="ext-answer__pill"
        :data-level="pill.level"
        :data-tooltip-title="`${pill.label} · ${pill.value}`"
        :title="pill.title"
      >
        <span class="ext-answer__pill-label">{{ pill.label }}</span>
        <span class="ext-answer__pill-value">{{ pill.value }}</span>
      </li>
    </ul>
    <p v-if="uniqueNote" class="ext-answer__note">{{ uniqueNote }}</p>
  </div>
</template>

<script setup lang="ts">
import type { IconName } from "../icons/icons";
import AppIcon from "../components/ui/AppIcon.vue";
import type { AnswerTone } from "../../core/crafting/item-answer";

/** A resposta do Ctrl+E de relance: a frase, três selos e os avisos. */
export interface AnswerPill {
  id: string;
  label: string;
  value: string;
  /** Bom, mais ou menos ou ruim: a cor do quadro. Ausente = sem avaliação. */
  level?: "good" | "fair" | "bad";
  /** Motivos, na dica do selo. */
  title: string;
}

defineProps<{
  tone: AnswerTone;
  headline: string;
  pills: AnswerPill[];
  uniqueNote?: string;
  /** A faixa do topo já diz o que fazer: aqui fica só o motivo. */
  quiet?: boolean;
  /** Título e corpo da dica de cálculo no ícone de informação. */
  explainTitle?: string;
  explainBody?: string;
}>();

const ICON: Record<AnswerTone, IconName> = {
  go: "check",
  maybe: "contrast",
  no: "close",
};
</script>

<style scoped>
.ext-answer {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
  font-size: 0.875rem;
}
[data-tone="go"] {
  --tone: var(--ext-verdict-run);
}
[data-tone="maybe"] {
  --tone: var(--ext-verdict-caution);
}
[data-tone="no"] {
  --tone: var(--ext-verdict-skip);
}
.ext-answer__head {
  display: flex;
  align-items: flex-start;
  gap: var(--ext-space-2);
  margin: 0;
  color: var(--tone);
  font-family: var(--ext-font-display);
  font-size: 1rem;
  font-weight: normal;
  line-height: 1.35;
}
[data-quiet="true"] .ext-answer__head {
  align-items: center;
  padding: var(--ext-space-2) var(--ext-space-3);
  border: 1px solid var(--ext-edge);
  border-radius: var(--ext-radius);
  background: color-mix(
    in srgb,
    oklch(from var(--tone) var(--ext-tint)) 12%,
    var(--ext-well)
  );
  color: var(--ext-gold);
  font: 600 0.9375rem/1.3 var(--ext-font-body);
}
.ext-answer__head > i {
  margin-top: var(--ext-space-1);
  color: var(--tone);
}
[data-quiet="true"] .ext-answer__head > i {
  margin-top: 0;
}
.ext-answer__info {
  margin-inline-start: auto;
  flex: none;
  display: inline-flex;
  align-items: center;
  padding: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: 0.875rem;
  cursor: help;
}
.ext-answer__info:hover,
.ext-answer__info:focus-visible {
  color: var(--ext-gold);
}
.ext-answer__pills {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-answer__pill {
  --level: var(--ext-ink);
  display: grid;
  gap: var(--ext-space-1);
  padding: var(--ext-pad-chip);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-raised);
  line-height: 1.3;
  cursor: help;
}
.ext-answer__pill[data-level="good"] {
  --level: var(--ext-verdict-run);
}
.ext-answer__pill[data-level="fair"] {
  --level: var(--ext-verdict-caution);
}
.ext-answer__pill[data-level="bad"] {
  --level: var(--ext-verdict-skip);
}
.ext-answer__pill-label {
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-answer__pill-value {
  color: var(--level);
  font-size: 0.875rem;
}
.ext-answer__note {
  margin: 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
</style>
