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
import type { WidgetManager } from "../../adapters/ee2/overlay";
import { gameWidgetsHidden } from "./game-widgets";
import { minimizedDockLayout } from "./minimized-dock";

/** Faixa discreta que reserva o lugar em linha dos widgets fixos ocultos no jogo. */
const wm = inject<WidgetManager>("wm")!;
const visible = computed(
  () =>
    !wm.active.value &&
    !gameWidgetsHidden.value &&
    !wm.widgets.value.some(
      (widget) => widget.wmZorder === "exclusive" && widget.wmWants === "show",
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
  border: var(--ext-frame);
  background: var(--ext-over);
}
</style>
