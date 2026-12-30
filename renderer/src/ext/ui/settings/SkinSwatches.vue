<template>
  <span class="ext-skins__swatches" aria-hidden="true">
    <span
      v-for="color in swatchesOf(skin)"
      :key="color"
      class="ext-skins__swatch"
      :style="{ backgroundColor: color }"
    />
  </span>
</template>

<script setup lang="ts">
import type { SkinDefinition } from "../../core/skins/skins";

/** As cinco cores que definem uma skin. */
defineProps<{ skin: SkinDefinition }>();

function swatchesOf(skin: SkinDefinition): string[] {
  const { bg: background, panel, accent, gold, glow } = skin.palette;
  return [background, panel, accent, gold, glow];
}
</script>

<style scoped>
.ext-skins__swatches {
  position: relative;
  display: flex;
  gap: var(--ext-space-1);
  margin-top: auto;
}
.ext-skins__swatch {
  width: 1rem;
  height: 0.5rem;
  border-radius: 1px;
  border: 1px solid color-mix(in srgb, currentcolor 22%, transparent);
}
</style>
