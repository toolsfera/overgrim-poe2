<template>
  <header
    class="ext-banner"
    :class="{ 'ext-banner--compact': compact }"
    :style="{ '--ext-banner': `var(--ext-banner-${art})` }"
  >
    <div class="ext-banner__row">
      <component :is="tag" class="ext-banner__title">{{ title }}</component>
      <slot name="aside" />
    </div>
    <p v-if="intro" class="ext-banner__intro">{{ intro }}</p>
    <slot />
  </header>
</template>

<script setup lang="ts">
import type { SkinBannerSlug } from "@ipc/ext/skins";

/** Cabeçalho pintado de uma janela: título, uma linha de explicação e a arte da skin. */
withDefaults(
  defineProps<{
    title: string;
    art: SkinBannerSlug;
    intro?: string;
    compact?: boolean;
    tag?: "h2" | "h3";
  }>(),
  { intro: undefined, tag: "h2" },
);
</script>
