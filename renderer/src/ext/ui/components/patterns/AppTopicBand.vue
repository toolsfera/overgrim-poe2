<template>
  <section class="ext-band">
    <div class="ext-band__row">
      <header>
        <h3>{{ title }}</h3>
        <small v-if="note">{{ note }}</small>
        <slot name="note" />
        <span
          v-if="progress !== undefined"
          class="ext-band__bar"
          aria-hidden="true"
          ><span :style="{ width: `${progress * 100}%` }"
        /></span>
      </header>
      <div class="ext-band__body"><slot /></div>
    </div>
  </section>
</template>

<script setup lang="ts">
/**
 * Um assunto por faixa: o nome e a explicação de um lado, o conteúdo do outro. Serve para etapa de um
 * roteiro (com `progress`) e para grupo de ajustes. Sem largura, o nome sobe.
 */
withDefaults(
  defineProps<{
    title: string;
    note?: string;
    /** De 0 a 1. */
    progress?: number;
  }>(),
  { note: undefined, progress: undefined },
);
</script>

<style scoped>
.ext-band {
  container-type: inline-size;
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-band__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ext-space-3);
  padding: var(--ext-pad-part);
}
.ext-band header {
  display: grid;
  align-content: start;
  justify-items: start;
  gap: var(--ext-space-1);
}
.ext-band h3 {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-box) / 1.3 var(--ext-font-display);
}
.ext-band header :is(small, :deep(small)) {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  line-height: 1.5;
  text-wrap: pretty;
}
.ext-band__bar {
  justify-self: stretch;
  height: 4px;
  margin-top: var(--ext-space-2);
  background: var(--ext-field);
}
.ext-band__bar > span {
  display: block;
  height: 100%;
  background: var(--ext-gold);
}
.ext-band__body {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--ext-space-3);
  min-width: 0;
  line-height: 1.5;
}
@container (min-width: 46rem) {
  .ext-band__row {
    grid-template-columns: var(--ext-band-title, 13rem) minmax(0, 1fr);
    gap: var(--ext-space-5);
  }
}
</style>
