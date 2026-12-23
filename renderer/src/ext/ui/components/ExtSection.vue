<template>
  <section class="ext-section">
    <h2 class="ext-section__title">
      {{ title }}<unsaved-dot :dirty="dirty" />
    </h2>
    <p v-if="intro" class="ext-section__intro">{{ intro }}</p>
    <div class="ext-section__body">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
/** Bloco com título no estilo do jogo, usado nas páginas de configuração. */
defineProps<{
  title: string;
  intro?: string;
  /** Mostra o pontinho de "alterado e não salvo" no título. */
  dirty?: boolean;
}>();
</script>

<style scoped>
.ext-section {
  margin-bottom: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-section__title {
  color: var(--ext-gold);
  margin: 0;
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-section__intro {
  margin: var(--ext-space-1) 0 0;
  color: var(--ext-muted);
  font-size: 0.875rem;
  max-width: 60ch;
}
.ext-section__body {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-3);
  margin-top: var(--ext-space-3);
}
</style>
