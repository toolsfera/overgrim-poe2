<template>
  <section class="ext-theme ext-tool">
    <header
      class="ext-banner ext-tool__head"
      :style="{ '--ext-banner': `var(--ext-banner-${banner})` }"
    >
      <h2>{{ title }}</h2>
      <slot name="actions" />
    </header>
    <div class="ext-tool__body"><slot /></div>
  </section>
</template>

<script setup lang="ts">
import type { SkinBannerSlug } from "@ipc/ext/skins";

defineProps<{
  title: string;
  banner: SkinBannerSlug;
}>();
</script>

<style scoped>
.ext-tool {
  container-type: inline-size;
  display: grid;
  gap: var(--ext-space-3);
  width: min(56rem, 94vw);
  max-height: 82vh;
  padding: var(--ext-space-3);
  overflow: auto;
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  font: 0.875rem var(--ext-font-body);
}
.ext-tool__body {
  display: grid;
  align-content: start;
  gap: var(--ext-space-3);
  min-width: 0;
}
.ext-docked .ext-tool,
.ext-docked .ext-tool__body {
  display: flex;
  flex: 1 0 auto;
  flex-direction: column;
}
.ext-tool__head {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
}
.ext-tool__head h2 {
  color: var(--ext-gold);
  font: normal var(--ext-text-title) var(--ext-font-display);
}
</style>
