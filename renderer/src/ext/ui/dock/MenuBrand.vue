<template>
  <!-- Quem é o app: o ícone, igual em todas as skins, e o nome. -->
  <div class="ext-brand" :class="{ 'ext-brand--tall': vertical }">
    <img class="ext-brand__logo" src="/images/ext/app-icon.webp" alt="" />
    <div>
      <strong class="ext-brand__name">{{ APP_NAME }}</strong>
      <span>Path of Exile 2</span>
      <span v-if="vertical">Overlay by Toolsfera</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { APP_NAME } from "@ipc/ext/brand";

defineProps<{ vertical?: boolean }>();
</script>

<style scoped>
.ext-brand {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: var(--ext-space-2);
  /* A mesma largura nos dois jeitos: se mudasse, a quebra de linha do menu mudaria junto. */
  width: 8.5rem;
  color: var(--ext-muted);
  font-size: 0.75rem;
  line-height: 1.35;
  white-space: nowrap;
}
.ext-brand--tall {
  flex-direction: column;
  text-align: center;
}
.ext-brand__logo {
  width: 2.75rem;
  height: 2.75rem;
}
.ext-brand--tall .ext-brand__logo {
  width: 4rem;
  height: 4rem;
}
.ext-brand__name,
.ext-brand span {
  display: block;
}
.ext-brand__name {
  color: var(--ext-gold);
  font: normal var(--ext-text-title) / 1.1 var(--ext-font-display);
}
</style>
