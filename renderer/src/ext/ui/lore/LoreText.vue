<template>
  <div class="ext-lore-text">
    <p v-for="(line, i) in lines" :key="i">{{ line }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

/**
 * Texto da história em parágrafos: no JSON, uma linha em branco separa um do outro. Sempre numa
 * coluna só, para a ordem de leitura não deixar dúvida.
 */
const props = defineProps<{ text: string }>();
const lines = computed(() => props.text.split("\n\n"));
</script>

<style scoped>
.ext-lore-text {
  margin-top: var(--ext-space-1);
  line-height: 1.7;
}
.ext-lore-text p {
  margin: 0;
  padding-bottom: var(--ext-space-2);
}
.ext-lore-text p:last-child {
  padding-bottom: 0;
}
</style>
