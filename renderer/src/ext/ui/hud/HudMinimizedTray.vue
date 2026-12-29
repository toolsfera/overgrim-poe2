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
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, var(--ext-bg) 78%, transparent);
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--ext-bronze) 36%, transparent),
    0 4px 14px rgb(0 0 0 / 0.72);
}
</style>
