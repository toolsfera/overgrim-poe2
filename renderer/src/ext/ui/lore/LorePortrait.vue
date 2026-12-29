<template>
  <div
    ref="root"
    class="ext-portrait"
    :class="{ 'ext-portrait--card': isSilhouette }"
    :tabindex="loaded && shownSrc ? 0 : undefined"
    @mouseenter="show"
    @mouseleave="spot = null"
    @focus="show"
    @blur="spot = null"
  >
    <!-- A figura sem rosto fica até o retrato chegar, ou no lugar dele quando não há. -->
    <img v-if="!loaded" :src="UNKNOWN" alt="" class="ext-portrait__unknown" />
    <img
      v-if="shownSrc"
      :src="shownSrc"
      :alt="name"
      class="ext-portrait__img"
      :data-ready="loaded || undefined"
      loading="lazy"
      referrerpolicy="no-referrer"
      @load="onImageLoad"
      @error="onImageError"
    />
    <!-- Fora do painel, que rola e cortaria a imagem. -->
    <teleport to="body">
      <figure
        v-if="spot && loaded && shownSrc"
        class="ext-theme ext-portrait__large ext-appear"
        :style="spot"
      >
        <img :src="shownSrc" alt="" referrerpolicy="no-referrer" />
        <figcaption>{{ name }}</figcaption>
      </figure>
    </teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { portraitLoad, setPortraitLoad } from "./portrait-loads";

const LORE_ART = `${import.meta.env.BASE_URL}images/ext/lore/`;
const UNKNOWN = `${LORE_ART}unknown.webp`;

const LOCAL_SILHOUETTES = new Set([
  "servi",
  "oswald",
  "rog",
  "tujen",
  "navali",
  "matiki",
  "yama",
  "thrax",
  "doryani-dream",
]);

/** Retrato do personagem. Com o mouse em cima, a mesma imagem no tamanho em que foi feita. */
const props = defineProps<{
  id?: string;
  name: string;
  image?: string;
}>();

const root = ref<HTMLElement | null>(null);
const spot = ref<Record<string, string> | null>(null);

const localSrc = computed(() =>
  props.id && LOCAL_SILHOUETTES.has(props.id)
    ? `${LORE_ART}${props.id}.webp`
    : "",
);
/** O retrato da wiki; sem ele, a silhueta daquele personagem. */
const shownSrc = computed(
  () =>
    [props.image, localSrc.value].find(
      (src) => src && portraitLoad(src) !== "broken",
    ) ?? "",
);
const loaded = computed(() => portraitLoad(shownSrc.value) === "ready");
const isSilhouette = computed(() =>
  Boolean(shownSrc.value && shownSrc.value === localSrc.value),
);

function onImageLoad(event: Event) {
  const { naturalWidth } = event.target as HTMLImageElement;
  setPortraitLoad(shownSrc.value, naturalWidth > 0 ? "ready" : "broken");
}
const onImageError = () => setPortraitLoad(shownSrc.value, "broken");

/** Espaço reservado para a imagem grande e a legenda; em rem, segue o tamanho da fonte. */
const ROOM_REM = { width: 24, height: 34 };

function show() {
  if (!loaded.value || !shownSrc.value || !root.value) return;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const width = ROOM_REM.width * rem;
  const height = Math.min(ROOM_REM.height * rem, window.innerHeight - 16);
  const box = root.value.getBoundingClientRect();
  const right = box.right + 12;
  const left =
    right + width < window.innerWidth ? right : box.left - 12 - width;
  spot.value = {
    left: `${Math.max(8, left)}px`,
    top: `${Math.max(8, Math.min(box.top, window.innerHeight - height - 8))}px`,
    maxWidth: `${width}px`,
  };
}
</script>

<style scoped>
.ext-portrait {
  position: relative;
  width: 100%;
  aspect-ratio: 6 / 7;
  overflow: hidden;
  border-radius: var(--ext-radius);
}
.ext-portrait > img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top;
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-portrait > .ext-portrait__unknown {
  border-color: var(--ext-line);
}
.ext-portrait__img:not([data-ready]) {
  opacity: 0;
}
.ext-portrait--card {
  aspect-ratio: 2 / 3;
}
.ext-portrait--card > img {
  object-fit: contain;
  border: 0;
}
.ext-portrait[tabindex] {
  cursor: zoom-in;
}
.ext-portrait__large {
  position: fixed;
  z-index: 1200;
  margin: 0;
  padding: var(--ext-space-2);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
  background: var(--ext-panel);
  box-shadow: var(--ext-shadow);
  pointer-events: none;
}
.ext-portrait__large img {
  display: block;
  width: 22rem;
  max-width: 100%;
  max-height: min(29rem, 80vh);
  object-fit: contain;
}
.ext-portrait__large figcaption {
  margin-top: var(--ext-space-1);
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
  text-align: center;
}
</style>
