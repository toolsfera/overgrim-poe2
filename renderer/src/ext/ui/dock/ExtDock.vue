<template>
  <div
    v-show="visible"
    ref="root"
    class="ext-theme ext-dock"
    :class="pos ? 'ext-dock--free' : `ext-dock--${layout.dockSide}`"
    :style="dockStyle"
  >
    <span
      class="ext-dock__resize"
      :title="t('dock.resize')"
      aria-hidden="true"
      @mousedown.prevent="startResize"
    />
    <!-- Segurar a borda de cima ou de baixo move o painel; no modo de mover, qualquer ponto. -->
    <template v-if="!movingHud">
      <span
        v-for="side in ['top', 'bottom']"
        :key="side"
        class="ext-dock__edge"
        :data-side="side"
        :title="t('dock.move')"
        aria-hidden="true"
        @mousedown="startMove"
      />
    </template>
    <span v-else class="ext-dock__cover" @mousedown="startMove" />
    <AppWindowFrame class="ext-dock__frame">
      <div class="ext-dock__inner">
        <div class="ext-dock__bar" @mousedown="startMove">
          <WindowAdvisor />
          <DockTabs
            :tabs="tabs"
            :all="windows"
            @move="startMove"
            @close="wm.hide"
            @open="wm.show"
          />
          <DockActions
            :can-close-others="tabs.length > 3"
            @close-others="closeOthers"
            @switch-side="switchSide"
            @undock="undock"
          />
        </div>
        <AppNoticeBar />
        <GameDataNotice />
        <div ref="body" class="ext-dock__body" role="tabpanel" />
      </div>
    </AppWindowFrame>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import type { WidgetManager } from "../../adapters/ee2/overlay";
import { registry } from "../../adapters/ee2/widget-registry";
import WindowAdvisor from "../ai/WindowAdvisor.vue";
import AppNoticeBar from "../app-notices/AppNoticeBar.vue";
import GameDataNotice from "../game-data/GameDataNotice.vue";
import { movingHud } from "../hud/hud-mode";
import { useExtI18n } from "../i18n";
import AppWindowFrame from "../layouts/AppWindowFrame.vue";
import { useOverlayZones } from "../layouts/overlay-zones-context";
import DockActions from "./DockActions.vue";
import DockTabs from "./DockTabs.vue";
import {
  activeDockId,
  dockPanel,
  dockTabWidth,
  isWidgetDocked,
  UNDOCKED_FLAG,
} from "./dock-store";
import { updateLayout, useDockDrag } from "./use-dock-drag";
import { useDockNotices } from "./use-dock-notices";
import { useDockPlace } from "./use-dock-place";
import { WIDGET_TYPE_ICONS, widgetImage } from "./widget-icons";

/** Painel lateral com uma aba por janela grande aberta; só a aba ativa aparece. */
const wm = inject<WidgetManager>("wm")!;
const { t } = useExtI18n();
const { t: tGlobal } = useI18n();
const { layout, dockAllowed } = useOverlayZones();

/** As janelas do painel, abertas ou não. */
const windows = computed(() => {
  if (!layout.value.dock) {
    return [];
  }

  return wm.widgets.value.filter(isWidgetDocked).map((window) => {
    const key = registry.widgets.find(
      ({ widget }) => widget.type === window.wmType,
    )?.widget.trNameKey;
    return {
      wmId: window.wmId,
      type: window.wmType,
      open: window.wmWants === "show",
      name: key ? tGlobal(key) : window.wmType,
      icon: WIDGET_TYPE_ICONS[window.wmType],
      image: widgetImage(window.wmType),
    };
  });
});
const tabs = computed(() => windows.value.filter((window) => window.open));

useDockNotices(tabs);

const visible = computed(() => tabs.value.length > 0 && dockAllowed.value);

// Janela recém-aberta vira a aba ativa; fechando a ativa, vai para a última que sobrou.
watch(
  () => tabs.value.map((tab) => tab.wmId),
  (ids, previous = []) => {
    const opened = ids.find((id) => !previous.includes(id));

    if (opened != null) {
      activeDockId.value = opened;
    } else if (
      activeDockId.value == null ||
      !ids.includes(activeDockId.value)
    ) {
      activeDockId.value = ids.length ? ids[ids.length - 1] : null;
    }
  },
  { immediate: true },
);

const body = ref<HTMLElement | null>(null);
const root = ref<HTMLElement | null>(null);
onMounted(() => (dockPanel.value = body.value));
onBeforeUnmount(() => (dockPanel.value = null));

const tabWidth = computed(() =>
  Math.max(0, ...tabs.value.map((tab) => dockTabWidth(tab.type))),
);
const drag = useDockDrag(root, tabWidth);
const { pos, startMove, startResize } = drag;
const dockStyle = useDockPlace(root, visible, tabWidth, drag);

/** Tira só a aba ativa do painel; ela volta pelo botão na própria janela. */
function undock() {
  if (activeDockId.value != null) {
    wm.setFlag(activeDockId.value, UNDOCKED_FLAG, true);
  }
}

function closeOthers() {
  const keep = activeDockId.value;

  for (const tab of tabs.value) {
    if (tab.wmId !== keep) {
      wm.hide(tab.wmId);
    }
  }
}

function switchSide() {
  updateLayout({
    dockSide: layout.value.dockSide === "right" ? "left" : "right",
    dockPos: null,
  });
}
</script>

<style scoped>
.ext-dock {
  position: absolute;
  /* Embaixo de qualquer janela solta: elas vêm depois no overlay, com ordem 1 ou mais. */
  z-index: 0;
  display: flex;
}
.ext-dock--free {
  top: auto;
  bottom: auto;
  height: 88%;
}
.ext-dock .ext-dock__frame {
  display: flex;
  width: 100%;
  height: 100%;
}
.ext-dock__inner {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 0;
  background: var(--ext-panel-surface);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}

/* Borda interna arrastável para mudar a largura. */
.ext-dock__resize {
  position: absolute;
  top: 10%;
  bottom: 10%;
  z-index: 3;
  width: 6px;
  cursor: ew-resize;
}
.ext-dock--right .ext-dock__resize {
  left: -2px;
}
.ext-dock--left .ext-dock__resize,
.ext-dock--free .ext-dock__resize {
  right: -2px;
}
.ext-dock__resize:hover {
  background: color-mix(in srgb, var(--ext-gold) 35%, transparent);
}

.ext-dock__edge {
  position: absolute;
  right: 0;
  left: 0;
  z-index: 2;
  height: 10px;
  cursor: move;
}
.ext-dock__edge[data-side="top"] {
  top: -4px;
}
.ext-dock__edge[data-side="bottom"] {
  bottom: -4px;
}
.ext-dock__edge:hover {
  background: color-mix(in srgb, var(--ext-gold) 35%, transparent);
}
/* O mesmo contorno das janelas soltas. */
.ext-dock__cover {
  position: absolute;
  inset: 0;
  z-index: 4;
  border: 1px dashed var(--ext-gold);
  border-radius: var(--ext-radius);
  cursor: move;
}
.ext-dock__cover:hover {
  border-style: solid;
  background: color-mix(in srgb, var(--ext-gold) 12%, transparent);
}

.ext-dock__bar {
  cursor: grab;
  display: flex;
  align-items: flex-end;
  gap: var(--ext-space-1);
  padding: var(--ext-frame-pad) var(--ext-window-pad) 0;
  border-bottom: 1px solid var(--ext-line);
}
.ext-dock__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
}
</style>

<style>
[data-ext-covers-xp] [data-wm-type="experience-tracker"] {
  visibility: hidden;
}

/* Quem rola é o corpo do painel, sem respiro em cima: o cabeçalho das tabelas prende no 0. */
.ext-dock__body .ext-theme {
  --ext-sticky-top: 0px;
}
/*
 * Dentro da aba a janela ocupa a largura e a altura toda e rola junto com o painel. Um bloco
 * dela com `flex: 1` (ou uma linha 1fr) fica com a sobra de altura.
 */
.ext-dock__body .ext-docked,
.ext-dock__body .ext-frame--docked {
  display: flex;
  flex: 1 0 auto;
  flex-direction: column;
  min-width: 0;
}
.ext-dock__body .ext-docked .ext-frame--docked > * {
  box-sizing: border-box;
  flex: 1 0 auto;
  align-content: start;
  width: 100% !important;
  max-width: none !important;
  max-height: none !important;
  overflow: visible !important;
  border: none !important;
  border-radius: 0 !important;
}
</style>
