<template>
  <ol class="ext-steplist">
    <li v-for="(step, i) in steps" :key="i">
      <b>{{ i + 1 }}</b>
      <RichText :text="step" />
    </li>
  </ol>
</template>

<script lang="ts">
export default { name: "ExtStepList" };
</script>

<script setup lang="ts">
import type { LocalizedText } from "../../core/waystone/types";
import RichText from "./RichText.vue";

/** Passos na ordem, com o número numa coluna só. */
defineProps<{ steps: readonly LocalizedText[] }>();
</script>

<style scoped>
.ext-steplist {
  display: grid;
  gap: var(--ext-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-steplist li {
  display: grid;
  grid-template-columns: 1.5rem 1fr;
  gap: var(--ext-space-3);
  line-height: 1.5;
}
.ext-steplist b {
  color: var(--ext-gold);
  font: normal 1.375rem/1.1 var(--ext-font-display);
  text-align: center;
}
</style>
