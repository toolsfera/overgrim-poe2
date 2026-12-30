<template>
  <svg
    class="ext-mapglyph"
    :style="{ '--mark': color }"
    :width="px"
    :height="px"
    viewBox="-1 -1 14 14"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : true"
    :title="label"
  >
    <defs>
      <radialGradient :id="`${uid}-hl`" cx="35%" cy="28%" r="70%">
        <stop offset="0" stop-color="#fff" stop-opacity="0.75" />
        <stop offset="0.45" stop-color="#fff" stop-opacity="0.12" />
        <stop offset="1" stop-color="#000" stop-opacity="0.35" />
      </radialGradient>
    </defs>
    <g
      v-for="layer in LAYERS"
      :key="layer"
      :fill="layer === 'base' ? color : `url(#${uid}-hl)`"
      :stroke="layer === 'base' ? 'rgba(0,0,0,0.85)' : 'none'"
      stroke-width="0.9"
      stroke-linejoin="round"
    >
      <circle v-if="icon.shape === 'Circle'" cx="6" cy="6" r="5.5" />
      <path v-else-if="SHAPE_PATHS[icon.shape]" :d="SHAPE_PATHS[icon.shape]" />
      <polygon
        v-else
        :points="SHAPE_POINTS[icon.shape] ?? SHAPE_POINTS.Square"
      />
    </g>
  </svg>
</template>

<script lang="ts">
export default { name: "ExtMapGlyph" };

const LAYERS = ["base", "shine"] as const;
/** Lado de cada tamanho do filtro: 0 é o grande. */
const SIZE_PX = [18, 15, 12] as const;
let instances = 0;
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { FilterMinimapIcon } from "../../core/loot-filter/types";
import { cssColorOf, SHAPE_PATHS, SHAPE_POINTS } from "./loot-filter-options";

/** Uma marca do mapa como o jogo desenha: forma, cor e tamanho. */
const props = withDefaults(
  defineProps<{
    icon: FilterMinimapIcon;
    label?: string;
    /** Quanto maior que na lista de rótulos. */
    zoom?: number;
  }>(),
  { label: undefined, zoom: 1 },
);
/** O SVG inline compartilha o documento: cada um tem o seu gradiente. */
const uid = `lf-glyph-${++instances}`;
const color = computed(() => cssColorOf(props.icon.color));
const px = computed(() => (SIZE_PX[props.icon.size] ?? 15) * props.zoom);
</script>

<style scoped>
.ext-mapglyph {
  display: block;
  flex: none;
  overflow: visible;
  filter: drop-shadow(0 0 2px var(--mark));
}
</style>
