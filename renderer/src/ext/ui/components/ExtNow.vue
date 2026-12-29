<template>
  <section class="ext-now">
    <div class="ext-now__row">
      <img v-if="image" :src="image" alt="" />
      <div class="ext-now__text">
        <small v-if="eyebrow">{{ eyebrow }}</small>
        <h3>{{ title }}</h3>
        <small v-if="note">{{ note }}</small>
        <slot />
      </div>
      <div v-if="$slots.side" class="ext-now__side"><slot name="side" /></div>
      <div v-if="$slots.actions" class="ext-now__acts">
        <slot name="actions" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
/**
 * O que importa agora, no alto da tela: o próximo passo, onde se está, o que comprar. Um só por tela.
 * `side` é o que se ganha ou o quanto já foi; `actions`, o botão.
 */
withDefaults(
  defineProps<{
    title: string;
    /** "Faça agora", "Você está em". */
    eyebrow?: string;
    note?: string;
    image?: string;
  }>(),
  { eyebrow: undefined, note: undefined, image: undefined },
);
</script>

<style scoped>
.ext-now {
  container-type: inline-size;
  border-radius: var(--ext-radius);
  background:
    linear-gradient(
      90deg,
      color-mix(in srgb, var(--ext-bronze) 30%, transparent),
      transparent 85%
    ),
    var(--ext-surface);
}
.ext-now__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-4) var(--ext-space-5);
  padding: var(--ext-pad-part);
}
.ext-now__row > img {
  flex: none;
  width: 4.5rem;
  height: 4.5rem;
  object-fit: contain;
}
.ext-now__text {
  display: grid;
  flex: 1 1 18rem;
  justify-items: start;
  gap: var(--ext-space-1);
  min-width: 0;
  line-height: 1.5;
}
.ext-now__text :deep(p) {
  max-width: 84rem;
  margin: 0;
}
.ext-now h3 {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-hero) / 1.2 var(--ext-font-display);
}
.ext-now :deep(small) {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-now__text > small:first-child::first-letter {
  text-transform: uppercase;
}
.ext-now__side {
  flex: 0 1 auto;
  max-width: 100%;
}
.ext-now__acts {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
/* Estreito, o que se ganha e o botão descem para a linha de baixo, na largura toda. */
@container (max-width: 38rem) {
  .ext-now__row > img {
    width: 3.25rem;
    height: 3.25rem;
  }
  .ext-now__text {
    flex-basis: 12rem;
  }
  .ext-now__side {
    flex: 1 1 100%;
  }
}
</style>
