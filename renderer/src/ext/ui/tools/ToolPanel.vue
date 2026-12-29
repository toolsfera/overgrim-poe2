<template>
  <AppWidgetLayout class="ext-theme ext-tool">
    <template #header>
      <AppWindowBanner :title="title" :art="banner">
        <template v-if="$slots.actions" #actions>
          <slot name="actions" />
        </template>
      </AppWindowBanner>
      <slot name="notice" />
    </template>
    <template v-if="$slots.toolbar" #toolbar><slot name="toolbar" /></template>
    <slot />
    <template v-if="$slots.aside" #aside><slot name="aside" /></template>
    <template v-if="$slots.footer" #footer><slot name="footer" /></template>
  </AppWidgetLayout>
</template>

<script setup lang="ts">
import type { SkinBannerSlug } from "@ipc/ext/skins";
import { AppWindowBanner, AppWidgetLayout } from "../components";

/** Janela de ferramenta: o cabeçalho da skin e os lugares do `AppWidgetLayout`. */
defineProps<{
  title: string;
  banner: SkinBannerSlug;
}>();
</script>

<style scoped>
.ext-tool {
  width: min(56rem, 94vw);
  max-height: 82vh;
  padding: var(--ext-window-pad);
  overflow: auto;
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  font: 0.875rem var(--ext-font-body);
}
</style>
