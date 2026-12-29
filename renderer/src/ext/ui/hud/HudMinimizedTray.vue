<template>
  <div
    v-if="tray"
    class="ext-theme ext-hud-tray"
    :style="{
      left: `${tray.left}px`,
      top: `${tray.top}px`,
      width: `${tray.width}px`,
      height: `${tray.height}px`,
    }"
    aria-hidden="true"
  />
</template>

<script setup lang="ts">
import { computed, inject } from "vue";
import type { WidgetManager } from "@/web/overlay/interfaces";
import { gameWidgetsHidden } from "./game-widgets";
import { minimizedDockLayout } from "./minimized-dock";

/** Faixa discreta que reserva o lugar em linha dos widgets fixos ocultos no jogo. */
const wm = inject<WidgetManager>("wm")!;
const visible = computed(
  () =>
    !wm.active.value &&
    !gameWidgetsHidden.value &&
    !wm.widgets.value.some(
      (w) => w.wmZorder === "exclusive" && w.wmWants === "show",
    ),
);
const tray = computed(() =>
  visible.value ? (minimizedDockLayout(wm.size.value)?.tray ?? null) : null,
);
</script>

<style scoped>
.ext-hud-tray {
  position: fixed;
  z-index: 1;
  pointer-events: none;
  box-sizing: border-box;
  /* A mesma moldura da faixa de experiência (leveling/XpThin.vue). */
  border: 1px solid color-mix(in srgb, var(--ext-gold) 28%, #000);
  background: rgb(4 4 3 / 0.88);
}
</style>
