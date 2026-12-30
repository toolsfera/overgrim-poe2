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

    <AppFrameClassic v-else :corners-only="cornersOnly" :edges="edges" />
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, inject, ref } from "vue";
import { skinFrameUrls } from "../../core/skins/skins";
import { DOCKED_KEY } from "../dock/dock-store";
import { useAppearance } from "../theme/use-skin";
import AppFrameClassic from "./AppFrameClassic.vue";
import { useFrameEdges } from "./use-frame-edges";

const CORNERS = ["tl", "tr", "bl", "br"] as const;

/**
 * Moldura das janelas do addon: usa a arte pintada da skin ativa (cantos, brasão,
 * laterais e rodapé) ou o fallback SVG quando `ornateFrames` está desligado. Os
 * ornamentos do meio só aparecem no lado que encosta na borda do monitor.
 */
export default defineComponent({
  name: "AppWindowFrame",
  components: { AppFrameClassic },
  props: {
    /** Janelinhas flutuantes: o brasão e as laterais ficam maiores que o conteúdo. */
    cornersOnly: { type: Boolean, default: false },
    /** Só os trilhos horizontais e verticais da moldura, sem os cantos ornamentais. */
    railsOnly: { type: Boolean, default: false },
  },
  setup() {
    const docked = inject(DOCKED_KEY, ref(false));
    const appearance = useAppearance();
    const frameUrls = computed(() => skinFrameUrls(appearance.value.skin));
    const frame = ref<HTMLElement | null>(null);
    const edges = useFrameEdges(frame);
    return {
      frame,
      edges,
      CORNERS,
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
  --frame-inset: 10px;
  padding: var(--frame-inset);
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
</style>
