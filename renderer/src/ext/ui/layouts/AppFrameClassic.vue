<template>
  <!-- Cantos: placa de metal em L com pontas, botão com gema no vértice e filete por dentro. -->
  <svg
    v-for="corner in CORNERS"
    :key="corner"
    class="ext-frame__corner"
    :class="`ext-frame__corner--${corner}`"
    viewBox="0 0 64 64"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient
        :id="`${uid}-metal-${corner}`"
        x1="0"
        y1="0"
        x2="1"
        y2="1"
      >
        <stop offset="0" stop-color="#f3d79b" />
        <stop offset="0.35" stop-color="#c39252" />
        <stop offset="1" stop-color="#4f3419" />
      </linearGradient>
      <radialGradient :id="`${uid}-stone-${corner}`" cx="0.4" cy="0.35" r="0.7">
        <stop offset="0" stop-color="#ff9a6b" />
        <stop offset="0.4" stop-color="#b3342a" />
        <stop offset="1" stop-color="#2e0905" />
      </radialGradient>
    </defs>
    <path
      d="M6.5 64 L3 58 L3 14 L14 3 L58 3 L64 6.5 L58 10 L16 10 L10 16 L10 58 Z"
      :fill="`url(#${uid}-metal-${corner})`"
      stroke="#0b0907"
      stroke-width="1"
      stroke-linejoin="round"
    />
    <path
      d="M6.5 55 V15.5 L15.5 6.5 H55"
      fill="none"
      stroke="#0b0907"
      stroke-width="0.8"
      opacity="0.55"
    />
    <path
      class="ext-frame__inner"
      d="M14 24 V16.5 Q14 14 16.5 14 H24"
      fill="none"
      stroke="#a87a45"
      stroke-width="1"
      opacity="0.85"
    />
    <circle
      cx="9"
      cy="9"
      r="6.2"
      :fill="`url(#${uid}-metal-${corner})`"
      stroke="#0b0907"
      stroke-width="1"
    />
    <circle cx="9" cy="9" r="3.3" :fill="`url(#${uid}-stone-${corner})`" />
  </svg>

  <template v-if="!cornersOnly">
    <!-- Brasão do topo: lâminas afinando para os lados e gema no centro. -->
    <svg
      v-show="edges.top"
      class="ext-frame__crest"
      viewBox="0 0 240 28"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient :id="`${uid}-blade`" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f3d79b" />
          <stop offset="0.5" stop-color="#b98a4e" />
          <stop offset="1" stop-color="#4f3419" />
        </linearGradient>
        <radialGradient :id="`${uid}-gem`" cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stop-color="#ff9a6b" />
          <stop offset="0.35" stop-color="#b3342a" />
          <stop offset="1" stop-color="#2e0905" />
        </radialGradient>
      </defs>
      <path
        d="M6 14 L72 10.5 L100 14 L72 17.5 Z M234 14 L168 10.5 L140 14 L168 17.5 Z"
        :fill="`url(#${uid}-blade)`"
        stroke="#0b0907"
        stroke-width="0.8"
      />
      <circle cx="62" cy="14" r="1.6" fill="#0b0907" />
      <circle cx="178" cy="14" r="1.6" fill="#0b0907" />
      <g
        fill="none"
        :stroke="`url(#${uid}-blade)`"
        stroke-width="1.5"
        stroke-linecap="round"
      >
        <path d="M98 14 C104 3 113 3 115 8" />
        <path d="M142 14 C136 3 127 3 125 8" />
        <path d="M98 14 C104 25 113 25 115 20" />
        <path d="M142 14 C136 25 127 25 125 20" />
      </g>
      <path
        d="M120 0.8 L137 14 L120 27.2 L103 14 Z"
        fill="#140f0b"
        :stroke="`url(#${uid}-blade)`"
        stroke-width="2"
      />
      <path
        d="M120 6 L130.5 14 L120 22 L109.5 14 Z"
        :fill="`url(#${uid}-gem)`"
      />
      <path
        d="M120 7.5 L125 11.5 L120 12.5 L114.5 11.5 Z"
        fill="#ffd2b8"
        opacity="0.35"
      />
    </svg>

    <!-- Remate de baixo, menor. -->
    <svg
      v-show="edges.bottom"
      class="ext-frame__foot"
      viewBox="0 0 120 28"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M8 14 L44 11.5 L56 14 L44 16.5 Z M112 14 L76 11.5 L64 14 L76 16.5 Z"
        :fill="`url(#${uid}-blade)`"
        stroke="#0b0907"
        stroke-width="0.6"
      />
      <path
        d="M60 6 L68 14 L60 22 L52 14 Z"
        fill="#140f0b"
        :stroke="`url(#${uid}-blade)`"
        stroke-width="1.6"
      />
      <path d="M60 10 L64 14 L60 18 L56 14 Z" :fill="`url(#${uid}-gem)`" />
    </svg>
  </template>
</template>

<script lang="ts">
let frames = 0;
</script>

<script setup lang="ts">
import type { FrameEdges } from "../../core/layout/frame-edges";

/** A moldura desenhada em SVG, para quando a arte pintada da skin está desligada. */
defineProps<{
  cornersOnly: boolean;
  edges: FrameEdges;
}>();

const CORNERS = ["tl", "tr", "bl", "br"] as const;
/** Ids dos gradientes únicos por moldura: várias janelas abertas ao mesmo tempo. */
const uid = `ext-frame-${++frames}`;
</script>

<style scoped>
.ext-frame__corner,
.ext-frame__crest,
.ext-frame__foot {
  position: absolute;
  z-index: 2;
  pointer-events: none;
  overflow: visible;
}
.ext-frame__corner {
  width: 64px;
  height: 64px;
}
.ext-frame__corner--tl {
  top: 4px;
  left: 0;
}
.ext-frame__corner--tr {
  top: 4px;
  right: 0;
  transform: scaleX(-1);
}
.ext-frame__corner--bl {
  bottom: 4px;
  left: 0;
  transform: scaleY(-1);
}
.ext-frame__corner--br {
  bottom: 4px;
  right: 0;
  transform: scale(-1, -1);
}
/* Embaixo o conteúdo rola por trás: o filete interno só fica nos cantos de cima. */
.ext-frame__corner--bl .ext-frame__inner,
.ext-frame__corner--br .ext-frame__inner {
  display: none;
}
.ext-frame__crest {
  top: 0;
  left: 50%;
  width: 240px;
  height: 28px;
  transform: translateX(-50%);
}
.ext-frame__foot {
  bottom: 0;
  left: 50%;
  width: 120px;
  height: 28px;
  transform: translateX(-50%);
}
</style>
