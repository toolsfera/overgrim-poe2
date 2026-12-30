<template>
  <div class="ext-atlas-map">
    <svg
      :viewBox="view"
      role="group"
      :aria-label="t('endgame.atlas.map')"
      preserveAspectRatio="xMidYMid meet"
    >
      <line
        v-for="edge in edges"
        :key="edge.key"
        :x1="edge.from.x"
        :y1="edge.from.y"
        :x2="edge.to.x"
        :y2="edge.to.y"
        :data-state="edge.state"
      />
      <g
        v-for="spot in spots"
        :key="spot.node.id"
        :transform="`translate(${spot.x} ${spot.y})`"
        :data-state="spot.state"
        :data-picked="spot.node.id === picked || undefined"
        :data-target="spot.step !== undefined || undefined"
        :title="spot.title"
        tabindex="0"
        role="button"
        :aria-label="spot.title"
        @click="emit('pick', spot.node.id)"
        @keydown.enter="emit('pick', spot.node.id)"
      >
        <circle :r="spot.r" />
        <image
          :href="passiveIcon(spot.node.icon)"
          :x="-spot.r * 0.86"
          :y="-spot.r * 0.86"
          :width="spot.r * 1.72"
          :height="spot.r * 1.72"
          :clip-path="`circle(${spot.r * 0.86}px at 50% 50%)`"
        />
        <g v-if="spot.step !== undefined" class="ext-atlas-map__step">
          <circle :cx="spot.r * 0.8" :cy="-spot.r * 0.8" r="52" />
          <text :x="spot.r * 0.8" :y="-spot.r * 0.8">{{ spot.step }}</text>
        </g>
      </g>
    </svg>
  </div>
</template>

<script lang="ts">
export default { name: "ExtAtlasTreeMap" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { AtlasNode, AtlasTree } from "../../core/endgame/atlas-tree";
import { useExtI18n } from "../i18n";
import { passiveIcon } from "../passive-icon";
import { useNames } from "./use-endgame-data";

/**
 * A árvore do Atlas deitada: no jogo ela sobe, e aqui o começo fica à esquerda, para caber na largura
 * da janela. Mostra o que já foi pego, o passo de agora e o resto da rota.
 */
const props = defineProps<{
  tree: AtlasTree;
  done: ReadonlySet<number>;
  /** Os nós do passo de agora. */
  now: ReadonlySet<number>;
  /** O número do passo, no nó em que ele termina. */
  steps: ReadonlyMap<number, number>;
  picked?: number;
}>();
const emit = defineEmits<{ (event: "pick", id: number): void }>();
const { t } = useExtI18n();
const { name } = useNames();

const MARGIN = 190;
const RADIUS = { small: 92, target: 120 };
const lying = (node: AtlasNode) => ({ x: -node.y, y: node.x });

const nodes = computed(() => [...props.tree.nodes.values()]);
const view = computed(() => {
  const points = nodes.value.map(lying);
  const list = points.map((part) => part.x);
  const point = points.map((entry) => entry.y);
  const [left, top] = [Math.min(...list) - MARGIN, Math.min(...point) - MARGIN];
  return [
    left,
    top,
    Math.max(...list) + MARGIN - left,
    Math.max(...point) + MARGIN - top,
  ].join(" ");
});

type State = "done" | "now" | "rest";
const has = (id: number) => id === props.tree.start || props.done.has(id);
const stateOf = (id: number): State =>
  has(id) ? "done" : props.now.has(id) ? "now" : "rest";

const spots = computed(() =>
  nodes.value
    .filter((node) => node.id !== props.tree.start)
    .map((node) => {
      const step = props.steps.get(node.id);
      return {
        node,
        ...lying(node),
        r: step === undefined ? RADIUS.small : RADIUS.target,
        step,
        state: stateOf(node.id),
        title: name(node.name),
      };
    }),
);
const edges = computed(() =>
  nodes.value.flatMap((from) =>
    [...(props.tree.links.get(from.id) ?? [])]
      .filter((id) => id > from.id)
      .map((id) => {
        const states = [stateOf(from.id), stateOf(id)];
        return {
          key: `${from.id}-${id}`,
          from: lying(from),
          to: lying(props.tree.nodes.get(id)!),
          state: states.includes("rest")
            ? "rest"
            : states.includes("now")
              ? "now"
              : "done",
        };
      }),
  ),
);
</script>

<style scoped>
.ext-atlas-map {
  overflow-x: auto;
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-atlas-map svg {
  display: block;
  width: 100%;
  min-width: 46rem;
}
line {
  stroke: color-mix(in srgb, var(--ext-ink) 22%, transparent);
  stroke-width: 14;
}
line[data-state="done"] {
  stroke: var(--ext-verdict-run);
}
line[data-state="now"] {
  stroke: var(--ext-verdict-caution);
  stroke-width: 22;
}
svg > g {
  cursor: pointer;
  outline: none;
}
svg > g > circle {
  fill: #0b0b0a;
  stroke: color-mix(in srgb, var(--ext-ink) 35%, transparent);
  stroke-width: 10;
}
svg > g[data-state="rest"] image {
  opacity: 0.55;
}
svg > g[data-state="rest"][data-target] image {
  opacity: 0.85;
}
svg > g[data-state="done"] > circle {
  stroke: var(--ext-verdict-run);
}
svg > g[data-state="now"] > circle {
  stroke: var(--ext-verdict-caution);
  stroke-width: 18;
}
svg > g:is(:hover, :focus-visible, [data-picked]) > circle {
  stroke: var(--ext-ink);
  stroke-width: 20;
}
svg > g:is(:hover, :focus-visible, [data-picked]) image {
  opacity: 1;
}
.ext-atlas-map__step circle {
  fill: var(--ext-ink);
}
.ext-atlas-map__step text {
  fill: var(--ext-bg);
  font: bold 72px var(--ext-font-body);
  text-anchor: middle;
  dominant-baseline: central;
}
</style>
