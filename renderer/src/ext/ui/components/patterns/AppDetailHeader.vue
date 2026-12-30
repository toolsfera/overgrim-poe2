<template>
  <header class="ext-sheet-head">
    <img v-if="image" :src="image" alt="" />
    <div class="ext-sheet-head__text">
      <h3 :data-unique="unique || undefined">
        <slot name="title">{{ title }}</slot>
      </h3>
      <small v-if="note">{{ note }}</small>
      <slot />
    </div>
    <div v-if="$slots.actions" class="ext-sheet-head__acts">
      <slot name="actions" />
    </div>
  </header>
</template>

<script setup lang="ts">
/** O começo de toda ficha: a arte e o nome do que foi escolhido, e o que se faz com ele. */
withDefaults(
  defineProps<{
    title: string;
    note?: string;
    image?: string;
    unique?: boolean;
  }>(),
  { note: undefined, image: undefined },
);
</script>

<style scoped>
.ext-sheet-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-3) var(--ext-space-4);
  padding: var(--ext-pad-part);
}
/* As artes do jogo são escuras: clareia para o item sair do fundo. */
.ext-sheet-head > img {
  flex: none;
  width: 4rem;
  height: 4rem;
  object-fit: contain;
  filter: brightness(1.25)
    drop-shadow(0 3px 8px rgb(0 0 0 / calc(0.8 * var(--ext-shade))));
}
.ext-sheet-head__text {
  flex: 1 1 11rem;
  min-width: 0;
  line-height: 1.5;
}
.ext-sheet-head__text :deep(p) {
  margin: 0;
}
.ext-sheet-head h3 {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-hero) / 1.2 var(--ext-font-display);
}
.ext-sheet-head h3[data-unique] {
  color: var(--ext-rarity-unique);
}
.ext-sheet-head__text > small {
  display: block;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-sheet-head__acts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
}
</style>
