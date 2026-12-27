<template>
  <header class="ext-theme ext-coltitle">
    <div>
      <h3>{{ t(`item_views.columns.${id}.title`) }}</h3>
      <p>{{ t(`item_views.columns.${id}.hint`) }}</p>
    </div>
    <slot />
  </header>
</template>

<script lang="ts">
export default { name: "ExtColumnTitle" };
</script>

<script setup lang="ts">
import { useExtI18n } from "../i18n";

/** O alto de cada parte da janela do item: o nome dela e a pergunta que ela responde. */
defineProps<{ id: "sell" | "build" | "craft" }>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-coltitle {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2) var(--ext-space-3);
  margin-bottom: var(--ext-space-3);
  background: none;
  font-family: var(--ext-font-body);
}
.ext-coltitle h3 {
  margin: 0;
  color: var(--ext-gold);
  font: 1.125rem/1.3 var(--ext-font-display);
}
.ext-coltitle p {
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
</style>
