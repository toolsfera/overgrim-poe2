<template>
  <!-- No painel com abas a moldura é a do painel: aqui só o conteúdo. -->
  <div v-if="docked" class="ext-frame--docked">
    <slot />
  </div>
  <div
    v-else
    ref="frame"
    class="ext-frame"
    :class="{ 'ext-frame--rails-only': railsOnly }"
  >
    <slot />

    <!-- Molduras pintadas da skin ativa (desligável em Configurações → Skins). -->
    <template v-if="ornate || railsOnly">
      <!-- Barras metálicas contínuas chanfradas ligando os 4 cantos -->
      <span class="ext-frame__rail ext-frame__rail--top" aria-hidden="true" />
      <span
        class="ext-frame__rail ext-frame__rail--bottom"
        aria-hidden="true"
      />
      <span class="ext-frame__rail ext-frame__rail--left" aria-hidden="true" />
      <span class="ext-frame__rail ext-frame__rail--right" aria-hidden="true" />
      <template v-if="ornate && !railsOnly">
        <img
          v-for="corner in CORNERS"
          :key="corner"
          class="ext-frame__img-corner"
          :class="`ext-frame__img-corner--${corner}`"
          :src="frameUrls.corner"
          alt=""
          aria-hidden="true"
        />
      </template>
      <template v-if="ornate && !cornersOnly && !railsOnly">
        <img
          v-if="edges.top"
          class="ext-frame__img-crest"
          :src="frameUrls.crest"
          alt=""
          aria-hidden="true"
        />
        <img
          v-if="edges.bottom"
          class="ext-frame__img-foot"
          :src="frameUrls.foot"
          alt=""
          aria-hidden="true"
        />
        <img
          v-if="edges.left"
          class="ext-frame__img-side ext-frame__img-side--left"
          :src="frameUrls.side"
          alt=""
          aria-hidden="true"
        />
        <img
          v-if="edges.right"
          class="ext-frame__img-side ext-frame__img-side--right"
          :src="frameUrls.side"
          alt=""
          aria-hidden="true"
        />
      </template>
    </template>

    <!-- Fallback SVG clássico quando molduras ornamentais estão desligadas. -->
    <template v-else>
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
          <radialGradient
            :id="`${uid}-stone-${corner}`"
            cx="0.4"
            cy="0.35"
            r="0.7"
          >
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
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, inject, ref } from "vue";
import { skinFrameUrls } from "../../core/skins/skins";
import { DOCKED_KEY } from "../dock/dock-store";
import { useAppearance } from "../theme/use-skin";
import { useFrameEdges } from "./use-frame-edges";

const CORNERS = ["tl", "tr", "bl", "br"] as const;
let next = 0;

/**
 * Moldura das janelas do addon: usa a arte pintada da skin ativa (cantos, brasão,
 * laterais e rodapé) ou o fallback SVG quando `ornateFrames` está desligado. Os
 * ornamentos do meio só aparecem no lado que encosta na borda do monitor.
 */
export default defineComponent({
  name: "AppWindowFrame",
  props: {
    /** Janelinhas flutuantes: o brasão e as laterais ficam maiores que o conteúdo. */
    cornersOnly: { type: Boolean, default: false },
    /** Só os trilhos horizontais e verticais da moldura, sem os cantos ornamentais. */
    railsOnly: { type: Boolean, default: false },
  },
  setup() {
    // Ids dos gradientes únicos por moldura: várias janelas abertas ao mesmo tempo.
    next += 1;
    const docked = inject(DOCKED_KEY, ref(false));
    const appearance = useAppearance();
    const frameUrls = computed(() => skinFrameUrls(appearance.value.skin));
    const frame = ref<HTMLElement | null>(null);
    const edges = useFrameEdges(frame);
    return {
      frame,
      edges,
      CORNERS,
      uid: `ext-frame-${next}`,
      docked,
      ornate: computed(() => appearance.value.ornateFrames),
      frameUrls,
    };
  },
});
</script>

<style scoped>
.ext-frame--docked {
  width: 100%;
}
.ext-frame {
  /* Moldura fechada com barras metálicas chanfradas ligando os 4 cantos, no aço da arte. */
  --rail: color-mix(in srgb, var(--ext-gold) 42%, var(--ext-bg));
  position: relative;
  isolation: isolate;
  width: fit-content;
  padding: 10px;
}
/* Segundo filete, por fora da borda do painel, com fundo escuro entre os dois. */
.ext-frame::before {
  content: "";
  position: absolute;
  inset: 4px;
  z-index: -1;
  background: color-mix(in srgb, var(--ext-bg) 92%, transparent);
  border: var(--ext-frame);
  box-shadow: 0 8px 32px rgb(0 0 0 / calc(0.6 * var(--ext-shade)));
}
.ext-frame__rail {
  position: absolute;
  z-index: 3;
  pointer-events: none;
  box-sizing: border-box;
  box-shadow:
    inset 0 0 0 1px rgb(0 0 0 / calc(0.85 * var(--ext-shade))),
    0 1px 4px rgb(0 0 0 / calc(0.7 * var(--ext-shade)));
}
.ext-frame__rail--top,
.ext-frame__rail--bottom {
  left: 6px;
  right: 6px;
  height: 10px;
  background: linear-gradient(
    to bottom,
    color-mix(in srgb, var(--ext-gold) 45%, var(--rail)) 0%,
    color-mix(in srgb, var(--rail) 68%, var(--ext-bg)) 22%,
    color-mix(in srgb, var(--ext-bg) 82%, var(--rail)) 45%,
    color-mix(in srgb, var(--ext-bg) 90%, #000) 55%,
    color-mix(in srgb, var(--rail) 60%, var(--ext-bg)) 80%,
    color-mix(in srgb, var(--ext-bg) 85%, #000) 100%
  );
  border-top: 1px solid color-mix(in srgb, var(--ext-gold) 35%, var(--rail));
  border-bottom: 1px solid rgb(0 0 0 / 90%);
}
.ext-frame__rail--top {
  top: 2px;
}
.ext-frame__rail--bottom {
  bottom: 2px;
  transform: scaleY(-1);
}
.ext-frame__rail--left,
.ext-frame__rail--right {
  top: 6px;
  bottom: 6px;
  width: 10px;
  background: linear-gradient(
    to right,
    color-mix(in srgb, var(--ext-gold) 42%, var(--rail)) 0%,
    color-mix(in srgb, var(--rail) 65%, var(--ext-bg)) 22%,
    color-mix(in srgb, var(--ext-bg) 82%, var(--rail)) 45%,
    color-mix(in srgb, var(--ext-bg) 90%, #000) 55%,
    color-mix(in srgb, var(--rail) 58%, var(--ext-bg)) 80%,
    color-mix(in srgb, var(--ext-bg) 85%, #000) 100%
  );
  border-left: 1px solid color-mix(in srgb, var(--ext-gold) 32%, var(--rail));
  border-right: 1px solid rgb(0 0 0 / 90%);
}
.ext-frame__rail--left {
  left: 2px;
}
.ext-frame__rail--right {
  right: 2px;
  transform: scaleX(-1);
}
.ext-frame--rails-only .ext-frame__rail--top,
.ext-frame--rails-only .ext-frame__rail--bottom {
  left: 2px;
  right: 2px;
}
.ext-frame--rails-only .ext-frame__rail--left,
.ext-frame--rails-only .ext-frame__rail--right {
  top: 2px;
  bottom: 2px;
}
.ext-frame__img-corner,
.ext-frame__img-crest,
.ext-frame__img-foot,
.ext-frame__img-side {
  position: absolute;
  pointer-events: none;
  user-select: none;
}
.ext-frame__img-corner {
  width: 64px;
  height: 64px;
  z-index: 4;
  object-fit: contain;
  object-position: top left;
  filter: drop-shadow(0 2px 5px rgb(0 0 0 / calc(0.85 * var(--ext-shade))));
}
.ext-frame__img-corner--tl {
  top: 0;
  left: 0;
}
.ext-frame__img-corner--tr {
  top: 0;
  right: 0;
  transform: scaleX(-1);
}
.ext-frame__img-corner--bl {
  bottom: 0;
  left: 0;
  transform: scaleY(-1);
}
.ext-frame__img-corner--br {
  bottom: 0;
  right: 0;
  transform: scale(-1, -1);
}
.ext-frame__img-crest {
  top: -10px;
  left: 50%;
  height: 36px;
  width: auto;
  max-width: 300px;
  z-index: 5;
  object-fit: contain;
  transform: translateX(-50%);
  filter: drop-shadow(0 2px 6px rgb(0 0 0 / calc(0.9 * var(--ext-shade))));
}
.ext-frame__img-foot {
  bottom: -8px;
  left: 50%;
  height: 28px;
  width: auto;
  max-width: 180px;
  z-index: 5;
  object-fit: contain;
  transform: translateX(-50%);
  filter: drop-shadow(0 2px 5px rgb(0 0 0 / calc(0.9 * var(--ext-shade))));
}
.ext-frame__img-side {
  top: 50%;
  width: 24px;
  height: auto;
  max-height: 150px;
  object-fit: contain;
  z-index: 5;
  filter: drop-shadow(0 2px 5px rgb(0 0 0 / calc(0.9 * var(--ext-shade))));
}
.ext-frame__img-side--left {
  left: -6px;
  transform: translateY(-50%);
}
.ext-frame__img-side--right {
  right: -6px;
  transform: translateY(-50%) scaleX(-1);
}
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
