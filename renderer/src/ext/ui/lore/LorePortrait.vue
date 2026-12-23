<template>
  <div
    ref="root"
    class="ext-portrait"
    :tabindex="image && !broken ? 0 : undefined"
    @mouseenter="show"
    @mouseleave="spot = null"
    @focus="show"
    @blur="spot = null"
  >
    <img
      v-if="image && !broken"
      :src="image"
      :alt="name"
      loading="lazy"
      referrerpolicy="no-referrer"
      @error="broken = true"
    />
    <LoreCrest v-else :name="name" :act="act" />
    <!-- Fora do painel, que rola e cortaria a imagem. -->
    <teleport to="body">
      <figure
        v-if="spot"
        class="ext-theme ext-portrait__large ext-appear"
        :style="spot"
      >
        <img :src="image" alt="" referrerpolicy="no-referrer" />
        <figcaption>{{ name }}</figcaption>
      </figure>
    </teleport>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import LoreCrest from "./LoreCrest.vue";

/** Retrato do personagem. Com o mouse em cima, a mesma imagem no tamanho em que foi feita. */
const props = defineProps<{ name: string; act: number; image: string }>();

const root = ref<HTMLElement | null>(null);
const broken = ref(false);
const spot = ref<Record<string, string> | null>(null);
/** Espaço reservado para a imagem grande e a legenda; em rem, segue o tamanho da fonte. */
const ROOM_REM = { width: 24, height: 34 };

function show() {
  if (!props.image || broken.value || !root.value) return;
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
.ext-portrait > img {
  display: block;
  width: 100%;
  aspect-ratio: 6 / 7;
  object-fit: cover;
  object-position: top;
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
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
