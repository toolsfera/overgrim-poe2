<template>
  <ul class="ext-cells">
    <li v-for="cell in cells" :key="cell.key">
      <span
        v-if="cell.image !== undefined"
        class="ext-cells__image"
        :data-round="round || undefined"
      >
        <img
          v-if="cell.image && !broken.has(cell.image)"
          :src="cell.image"
          alt=""
          loading="lazy"
          @error="broken.add(cell.image)"
        />
        <AppIcon v-else name="star" />
      </span>
      <div>
        <strong>{{ cell.title }}</strong>
        <small v-if="cell.note">{{ cell.note }}</small>
        <p v-for="line in cell.lines" :key="line">{{ line }}</p>
        <slot name="cell" :cell="cell" />
      </div>
    </li>
  </ul>
</template>

<script lang="ts">
export interface AppCard {
  key: string | number;
  title: string;
  /** O nome em inglês, ou de onde vem. */
  note?: string;
  /** Vazio: tem lugar de figura, mas ainda sem figura. */
  image?: string;
  /** O que ele faz, uma frase por linha. */
  lines?: readonly string[];
}
</script>

<script setup lang="ts">
import { reactive } from "vue";
import AppIcon from "../ui/AppIcon.vue";

/**
 * Coisas do mesmo tipo lado a lado: cada uma na sua caixa, com figura, nome e o que faz. Sem a caixa,
 * nomes em colunas viram texto solto e ninguém sabe onde um termina.
 */
defineProps<{ cells: readonly AppCard[]; round?: boolean }>();
const broken = reactive(new Set<string>());
</script>

<style scoped>
.ext-cells {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-cells > li {
  /* Poucos crescem até uma linha confortável de ler, em vez de deixar metade da tela vazia. */
  display: flex;
  flex: 1 1 16rem;
  gap: var(--ext-space-3);
  min-width: 0;
  max-width: 34rem;
  padding: var(--ext-pad-box);
  border-radius: var(--ext-radius);
  background: var(--ext-cell);
  line-height: 1.45;
}
.ext-cells li > div {
  min-width: 0;
}
.ext-cells__image {
  display: grid;
  flex: none;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  color: var(--ext-muted);
}
.ext-cells__image[data-round] {
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--ext-gold) 45%, transparent);
  border-radius: 50%;
  background: var(--ext-well);
}
.ext-cells img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.ext-cells strong {
  display: block;
  color: var(--ext-ink);
  font: normal var(--ext-text-md) / 1.3 var(--ext-font-display);
}
.ext-cells small {
  display: block;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-cells p {
  margin: var(--ext-space-1) 0 0;
  color: var(--ext-muted);
}
</style>
