<template>
  <header class="ext-gemhead">
    <b v-if="order">{{ order }}</b>
    <img :src="icon" alt="" draggable="false" />
    <h4>{{ name }}</h4>
    <slot />
  </header>
</template>

<script lang="ts">
export default { name: "ExtGemSkillHead" };
</script>

<script setup lang="ts">
/** A habilidade acima das trocas dela: a faixa pintada diz onde os reforços entram. */
defineProps<{ name: string; icon?: string; order?: number }>();
</script>

<style scoped>
.ext-gemhead {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-space-1) var(--ext-space-4);
  background: color-mix(in srgb, var(--ext-bronze) 26%, transparent);
  color: var(--ext-muted);
}
.ext-gemhead img {
  width: 1.75rem;
  height: 1.75rem;
  object-fit: contain;
}
.ext-gemhead b {
  min-width: 1rem;
  color: var(--ext-gold);
  font: normal var(--ext-text-md) var(--ext-font-display);
  text-align: center;
}
.ext-gemhead h4 {
  flex: 1;
  min-width: 0;
  margin: 0;
  color: var(--ext-ink);
  font: normal var(--ext-text-lg) var(--ext-font-display);
}
</style>
