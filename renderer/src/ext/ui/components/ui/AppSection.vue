<template>
  <section class="ext-section">
    <div class="ext-section__row">
      <header>
        <h2 class="ext-section__title">
          {{ title }}<unsaved-dot :dirty="dirty" />
        </h2>
        <p v-if="intro" class="ext-section__intro">{{ intro }}</p>
      </header>
      <div class="ext-section__body">
        <slot />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
/** Um assunto numa página de configuração: o nome de um lado e as opções do outro. Sem largura, o nome sobe. */
defineProps<{
  title: string;
  intro?: string;
  /** Mostra o pontinho de "alterado e não salvo" no título. */
  dirty?: boolean;
}>();
</script>

<style scoped>
.ext-section {
  container-type: inline-size;
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-section__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ext-space-4);
  padding: var(--ext-pad-part);
}
.ext-section__title {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-box) / 1.3 var(--ext-font-display);
}
.ext-section__intro {
  margin: var(--ext-space-1) 0 0;
  max-width: 60ch;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  line-height: 1.5;
}
.ext-section__body {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-4);
  min-width: 0;
  line-height: 1.5;
}
@container (min-width: 46rem) {
  .ext-section__row {
    grid-template-columns: 13rem minmax(0, 1fr);
    gap: var(--ext-space-5);
  }
}
</style>
