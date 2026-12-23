<template>
  <span class="ext-faction" :data-faction="faction" aria-hidden="true" />
</template>

<script setup lang="ts">
/** Marca da facção: cor e forma, para não depender só da cor. As mesmas do mapa. */
defineProps<{ faction: string }>();
</script>

<style scoped>
.ext-faction {
  display: inline-block;
  flex: none;
  width: 0.6875rem;
  height: 0.6875rem;
  border-radius: 50%;
  background: var(--ext-muted);
}
.ext-faction[data-faction="Maraketh"] {
  background: #e3ab45;
}
.ext-faction[data-faction="Ezomyte"] {
  border-radius: 0;
  background: #58ad78;
}
.ext-faction[data-faction="Karui"] {
  border-radius: 0;
  background: #6da5e8;
  clip-path: polygon(50% 0, 100% 100%, 0 100%);
}
</style>
