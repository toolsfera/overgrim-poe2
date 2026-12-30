<template>
  <component :is="tag" class="ext-stat" :data-tone="tone" :title="hint">
    <AppIcon :name="icon" v-if="icon" />
    <span class="ext-stat__label">{{ label }}</span>
    <span class="ext-stat__value">
      <strong><slot /></strong>
      <span v-if="of">/ {{ of }}</span>
      <span v-if="note" class="ext-stat__note">{{ note }}</span>
    </span>
    <span v-if="ratio !== undefined" class="ext-stat__bar" aria-hidden="true">
      <span :style="{ width: `${Math.max(0, Math.min(100, ratio))}%` }" />
    </span>
  </component>
</template>

<script setup lang="ts">
import type { IconName } from "../../icons/icons";
import AppIcon from "../ui/AppIcon.vue";
/** Um número com nome, dentro de uma `<ul class="ext-stats">`. A cor (`tone`) diz se está em dia. */
withDefaults(
  defineProps<{
    /** `button`: o quadro inteiro leva a algum lugar. */
    tag?: "li" | "button";
    label: string;
    icon?: IconName;
    tone?: "ok" | "low" | "bad";
    /** O alvo ou o total, depois da barra ("/ 75%"). */
    of?: string;
    note?: string;
    /** 0 a 100: desenha a barra de progresso. */
    ratio?: number;
    hint?: string;
  }>(),
  {
    tag: "li",
    icon: undefined,
    tone: undefined,
    of: undefined,
    note: undefined,
    ratio: undefined,
    hint: undefined,
  },
);
</script>

<style>
.ext-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr));
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>

<style scoped>
.ext-stat {
  --tone: var(--ext-gold);
  display: grid;
  grid-template-columns: auto 1fr;
  align-content: start;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-2);
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
/* Em dia fica sem cor: só o que está abaixo do alvo chama atenção. */
.ext-stat[data-tone="ok"] {
  --tone: var(--ext-muted);
}
.ext-stat[data-tone="low"] {
  --tone: var(--ext-verdict-caution);
}
.ext-stat[data-tone="bad"] {
  --tone: var(--ext-verdict-skip);
}
.ext-stat i {
  width: 1.25em;
  color: var(--tone);
  text-align: center;
}
.ext-stat__label {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-stat__value {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--ext-space-1);
  grid-column: 1 / -1;
  color: var(--ext-muted);
  font-variant-numeric: tabular-nums;
}
.ext-stat__value strong {
  color: var(--ext-ink);
  font-size: 1.125rem;
}
.ext-stat:is([data-tone="low"], [data-tone="bad"]) .ext-stat__value strong {
  color: var(--tone);
}
button.ext-stat {
  text-align: start;
}
button.ext-stat:hover,
.ext-stat[aria-current="true"] {
  border-color: var(--ext-gold);
}
.ext-stat__note {
  margin-inline-start: auto;
  font-size: 0.8125rem;
}
.ext-stat__bar {
  grid-column: 1 / -1;
  height: 3px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--ext-line);
}
.ext-stat__bar span {
  display: block;
  height: 100%;
  background: var(--tone);
}
</style>
