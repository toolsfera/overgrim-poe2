<template>
  <AppWidgetLayout
    class="ext-theme ext-view"
    :class="{ 'ext-view--sized': sized }"
    :aside="aside"
  >
    <template #header>
      <AppWindowBanner :title="title" :art="art" :intro="intro">
        <template v-if="$slots.badge" #aside><slot name="badge" /></template>
        <slot name="heading" />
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
import AppWidgetLayout from "./AppWidgetLayout.vue";
import AppWindowBanner from "./AppWindowBanner.vue";

/**
 * A casca de toda janela: o cabeçalho da skin, a superfície, o respiro e os lugares do
 * `AppWidgetLayout`. No cabeçalho, `badge` vai ao lado do título, `heading` embaixo dele e `actions` à
 * direita; `notice` é o aviso logo depois. O erro de desenho quem segura é a janela (`AppErrorBoundary`).
 */
withDefaults(
  defineProps<{
    title: string;
    /** A arte da skin no cabeçalho. */
    art: SkinBannerSlug;
    intro?: string;
    aside?: "before" | "after";
    /** A janela solta usa a medida padrão. Sem isto, quem monta a janela dá a dela. */
    sized?: boolean;
  }>(),
  { intro: undefined, aside: "after" },
);
</script>

<style scoped>
.ext-view {
  padding: var(--ext-window-pad);
  background: var(--ext-panel-surface);
}
.ext-view--sized {
  width: min(56rem, 94vw);
  max-height: 82vh;
  overflow: auto;
  color: var(--ext-ink);
  font: 0.875rem var(--ext-font-body);
}
</style>
