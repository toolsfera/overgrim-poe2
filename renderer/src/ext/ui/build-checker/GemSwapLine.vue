<template>
  <component
    :is="hit ? 'button' : 'div'"
    :type="hit ? 'button' : undefined"
    class="ext-gemline"
    :data-leaving="leaving || undefined"
  >
    <span class="ext-gemline__grid">
      <img
        v-if="icon"
        :src="icon"
        alt=""
        class="ext-gemline__icon"
        draggable="false"
      />
      <span class="ext-gemline__name">
        <button
          v-if="openHint && !hit"
          type="button"
          :title="openHint"
          @click="emit('open')"
        >
          {{ name }}
        </button>
        <span v-else :title="english">{{ name }}</span>
      </span>
      <span class="ext-gemline__why">
        <slot name="before" />
        <span>{{ why }}</span>
        <slot name="meta" />
        <span
          v-for="flag in flags"
          :key="flag.label"
          class="ext-gemline__flag"
          :data-tooltip-title="flag.hint && flag.label"
          :title="flag.hint"
        >
          <ExtIcon name="warning" />{{ flag.label }}
        </span>
      </span>
      <span
        v-if="gain"
        class="ext-gemline__gain"
        :data-way="gain.way"
        :title="gain.hint"
        >{{ gain.text }}</span
      >
      <span v-else-if="role" class="ext-gemline__role" :title="roleHint">{{
        role
      }}</span>
    </span>
  </component>
</template>

<script lang="ts">
export default { name: "ExtGemSwapLine" };
</script>

<script setup lang="ts">
import { ExtIcon } from "../components";
import type { GemLine } from "./use-gem-line";

/**
 * Uma troca de gema. A que entra vem primeiro e é o texto forte, sempre na mesma coluna: é ela que se
 * procura no jogo. Quem sai, o papel e os avisos ficam ao lado ou, sem espaço, embaixo.
 */
withDefaults(
  defineProps<
    GemLine & {
      /** Com a dica, o nome abre a gema no guia. */
      openHint?: string;
      /** A linha inteira é clicável. */
      hit?: boolean;
    }
  >(),
  {
    english: undefined,
    icon: undefined,
    gain: undefined,
    role: undefined,
    roleHint: undefined,
    openHint: undefined,
  },
);
const emit = defineEmits<{ (e: "open"): void }>();
</script>

<style scoped>
.ext-gemline {
  container: gem-line / inline-size;
  display: block;
  flex: 1;
  min-width: 0;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: start;
}
button.ext-gemline {
  cursor: pointer;
}
.ext-gemline__grid {
  display: grid;
  grid-template:
    "icon name gain" auto
    "icon why why" auto / auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 0 var(--ext-space-2);
  line-height: 1.3;
}
.ext-gemline__icon {
  grid-area: icon;
  width: 1.75rem;
  height: 1.75rem;
  object-fit: contain;
}
.ext-gemline__name {
  grid-area: name;
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--ext-ink);
  font-size: var(--ext-text-md);
  font-weight: 600;
}
.ext-gemline__name button {
  text-align: start;
}
.ext-gemline__name button:hover {
  color: var(--ext-gold);
}
.ext-gemline__why {
  grid-area: why;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 var(--ext-space-2);
  min-width: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-gemline__flag {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  color: var(--ext-verdict-caution);
}
.ext-gemline__flag[title] {
  cursor: help;
}
.ext-gemline__gain,
.ext-gemline__role {
  grid-area: gain;
  font-size: var(--ext-text-sm);
  white-space: nowrap;
}
.ext-gemline__role {
  color: var(--ext-muted);
}
.ext-gemline__gain {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.ext-gemline__gain[data-way="up"] {
  color: var(--ext-verdict-run);
}
.ext-gemline__gain[data-way="down"] {
  color: var(--ext-verdict-skip);
}
.ext-gemline[data-leaving] .ext-gemline__name {
  color: var(--ext-muted);
  font-weight: normal;
}
.ext-gemline[data-leaving] .ext-gemline__icon {
  opacity: 0.55;
}
/* Com largura, tudo numa linha só: nome e motivo em colunas que se alinham de linha em linha. */
@container gem-line (min-width: 30rem) {
  .ext-gemline__grid {
    grid-template: "icon name why gain" auto / auto 40% minmax(0, 1fr) auto;
  }
}
</style>
