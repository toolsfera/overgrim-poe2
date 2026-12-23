<template>
  <svg
    class="ext-crest"
    viewBox="0 0 48 56"
    role="img"
    :aria-label="name"
    :style="{ '--crest': color }"
  >
    <path
      d="M24 2 L44 9 V27 C44 40 35 49 24 54 C13 49 4 40 4 27 V9 Z"
      class="ext-crest__shield"
    />
    <path
      d="M24 7 L39 12 V27 C39 37 32 44 24 48 C16 44 9 37 9 27 V12 Z"
      class="ext-crest__inner"
    />
    <text x="24" y="34" text-anchor="middle" class="ext-crest__letter">
      {{ letter }}
    </text>
  </svg>
</template>

<script lang="ts">
import { computed, defineComponent, type PropType } from "vue";

/** Cores por ato: um brasão nosso enquanto o retrato da wiki não foi preenchido. */
const ACT_COLORS = [
  "#9a8a5c",
  "#6f8f4e",
  "#b08a4a",
  "#4f8a7a",
  "#5a6f9a",
  "#9a6a8a",
  "#a0503c",
];

export default defineComponent({
  name: "ExtLoreCrest",
  props: {
    name: { type: String, required: true },
    act: { type: Number, required: true },
    locked: { type: Boolean as PropType<boolean>, default: false },
  },
  setup(props) {
    const letter = computed(() =>
      props.locked
        ? "?"
        : (props.name.replace(/^The /, "").charAt(0) || "?").toUpperCase(),
    );
    const color = computed(() =>
      props.locked
        ? "#5c5648"
        : (ACT_COLORS[props.act % ACT_COLORS.length] ?? ACT_COLORS[0]),
    );
    return { letter, color };
  },
});
</script>

<style scoped>
.ext-crest {
  display: block;
  width: 100%;
  aspect-ratio: 6 / 7;
}
.ext-crest__shield {
  fill: color-mix(in srgb, var(--crest) 35%, #14110d);
  stroke: var(--crest);
  stroke-width: 1.5;
}
.ext-crest__inner {
  fill: none;
  stroke: color-mix(in srgb, var(--crest) 60%, transparent);
  stroke-width: 1;
}
.ext-crest__letter {
  fill: #efe3c2;
  font-family: var(--ext-font-display);
  font-size: 18px;
}
</style>
