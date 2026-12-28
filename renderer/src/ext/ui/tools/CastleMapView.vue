<template>
  <svg
    v-if="map.nodes.length"
    class="ext-castles-map"
    :viewBox="`0 0 ${map.width} ${map.height}`"
    role="img"
    :aria-label="label"
  >
    <line
      v-for="(edge, i) in map.edges"
      :key="i"
      :x1="edge.a.x"
      :y1="edge.a.y"
      :x2="edge.b.x"
      :y2="edge.b.y"
      :data-on="
        edge.a.castle.index === selected || edge.b.castle.index === selected
      "
    />
    <g
      v-for="node in map.nodes"
      :key="node.castle.index"
      :transform="`translate(${node.x} ${node.y})`"
      :data-faction="node.castle.faction"
      :data-dim="
        !visible.has(node.castle.index) && node.castle.index !== selected
      "
      :data-selected="node.castle.index === selected"
      :data-state="
        node.castle.flags?.UnderAttack
          ? 'attack'
          : node.castle.flags?.BloodMoon
            ? 'moon'
            : undefined
      "
      role="button"
      tabindex="0"
      :aria-label="describe(node.castle)"
      :aria-pressed="node.castle.index === selected"
      @click="$emit('select', node.castle.index)"
      @keydown.enter.prevent="$emit('select', node.castle.index)"
      @keydown.space.prevent="$emit('select', node.castle.index)"
    >
      <title>{{ describe(node.castle) }}</title>
      <!-- Área de clique maior que o desenho. -->
      <circle r="0.9" class="ext-castles-map__hit" />
      <circle
        v-if="
          node.castle.index === selected ||
          node.castle.flags?.UnderAttack ||
          node.castle.flags?.BloodMoon
        "
        :r="node.size + 0.28"
        class="ext-castles-map__ring"
      />
      <path
        :d="shape(node.castle.faction, node.size)"
        class="ext-castles-map__mark"
      />
    </g>
  </svg>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { castleMap } from "../../core/tools/castle-map";
import type { Castle } from "../../core/tools/public-market";

/** Os castelos onde ficam no Atlas, ligados aos vizinhos; clicar escolhe um. */
const props = defineProps<{
  castles: Castle[];
  /** Índices que passam nos filtros; os outros ficam apagados. */
  visible: ReadonlySet<number>;
  selected: number | null;
  label: string;
  describe: (castle: Castle) => string;
}>();
defineEmits<{ (e: "select", index: number): void }>();

const map = computed(() => castleMap(props.castles));

function shape(faction: string, r: number): string {
  if (faction === "Ezomyte") return `M${-r} ${-r}H${r}V${r}H${-r}Z`;
  if (faction === "Karui")
    return `M0 ${-r * 1.15}L${r * 1.15} ${r}H${-r * 1.15}Z`;
  return `M${-r} 0A${r} ${r} 0 1 0 ${r} 0A${r} ${r} 0 1 0 ${-r} 0Z`;
}
</script>

<style scoped>
.ext-castles-map {
  display: block;
  width: 100%;
  max-height: max(24rem, 48vh);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-castles-map line {
  stroke: var(--ext-line);
  stroke-width: 0.08;
}
.ext-castles-map line[data-on="true"] {
  stroke: var(--ext-gold);
  stroke-width: 0.14;
}
.ext-castles-map g {
  cursor: pointer;
  outline: none;
}
.ext-castles-map g:focus-visible .ext-castles-map__mark {
  stroke: var(--ext-gold);
  stroke-width: 0.22;
}
.ext-castles-map__hit {
  fill: transparent;
}
.ext-castles-map__mark {
  fill: var(--ext-muted);
  stroke: var(--ext-bg);
  stroke-width: 0.08;
}
g[data-faction="Maraketh"] .ext-castles-map__mark {
  fill: #e3ab45;
}
g[data-faction="Ezomyte"] .ext-castles-map__mark {
  fill: #58ad78;
}
g[data-faction="Karui"] .ext-castles-map__mark {
  fill: #6da5e8;
}
g[data-dim="true"] {
  opacity: 0.18;
}
g:hover .ext-castles-map__mark {
  stroke: var(--ext-ink);
}
.ext-castles-map__ring {
  fill: none;
  stroke: var(--ext-ink);
  stroke-width: 0.12;
}
g[data-state="attack"]:not([data-selected="true"]) .ext-castles-map__ring {
  stroke: var(--ext-verdict-skip);
}
g[data-state="moon"]:not([data-selected="true"]) .ext-castles-map__ring {
  stroke: var(--ext-glow);
}
</style>
