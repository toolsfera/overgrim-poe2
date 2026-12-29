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
    <ExtFrame class="ext-dock__frame">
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
          <button
            v-if="sideCollapsed"
            type="button"
            class="ext-dock__action"
            :title="t('side_panel.reopen')"
            :aria-label="t('side_panel.reopen')"
            @click="sideCollapsed = false"
          >
            <ExtIcon name="columns" />
          </button>
          <button
            v-if="tabs.length > 3"
            type="button"
            class="ext-dock__action"
            :title="t('dock.close_others')"
            :aria-label="t('dock.close_others')"
            @click="closeOthers"
          >
            <ExtIcon name="close" />
          </button>
          <button
            type="button"
            class="ext-dock__action"
            :title="t('dock.side')"
            :aria-label="t('dock.side')"
            @click="switchSide"
          >
            <ExtIcon name="swap" />
          </button>
          <button
            type="button"
            class="ext-dock__action"
            :title="t('dock.undock')"
            :aria-label="t('dock.undock')"
            :disabled="activeDockId == null"
            @click="undock"
          >
            <ExtIcon name="external" />
          </button>
        </div>
        <AppNoticeBar />
        <GameDataNotice />
        <div ref="body" class="ext-dock__body" role="tabpanel" />
      </div>
    </ExtFrame>
  </div>
</template>

<script setup lang="ts">
import ExtIcon from "../components/ExtIcon.vue";
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import { useI18n } from "vue-i18n";
import { AppConfig } from "@/web/Config";
import type { WidgetManager } from "@/web/overlay/interfaces";
import type { WidgetMenu } from "@/web/overlay/widgets";
import { registry } from "@/web/overlay/widget-registry";
import { DOCK_WIDTH_LIMITS } from "../../core/settings/addon-settings";
import {
  edgePadding,
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { dockSpace } from "../../core/layout/dock-space";
import { xpEditing } from "../leveling/xp-edit-store";
import { movingHud } from "../hud/hud-mode";
import { looseLayout } from "../layout/window-magnet";
import WindowAdvisor from "../ai/WindowAdvisor.vue";
import ExtFrame from "../components/ExtFrame.vue";
import AppNoticeBar from "../app-notices/AppNoticeBar.vue";
import { watchAppNotices } from "../app-notices/app-notices-store";
import GameDataNotice from "../game-data/GameDataNotice.vue";
import { noticeTitle, watchGameData } from "../game-data/game-data-store";
import { showToast } from "../toast/toast-store";
import { localize, useExtI18n } from "../i18n";
import {
  activeDockId,
  dockPanel,
  dockTabWidth,
  isWidgetDocked,
  overlayOpenedByHotkey,
  UNDOCKED_FLAG,
  stripBox,
} from "./dock-store";
import { decisorHeight, sideCollapsed, sideColumnWidth } from "./side-store";
import { MENU_SELECTOR, XP_SELECTOR } from "./beside-menu";
import DockTabs from "./DockTabs.vue";
import { WIDGET_TYPE_ICONS, widgetImage } from "./widget-icons";

/** Painel lateral com uma aba por janela grande aberta; só a aba ativa aparece. */
const wm = inject<WidgetManager>("wm")!;
const { t, locale } = useExtI18n();
const { t: tGlobal } = useI18n();

const layout = computed(() => getAddonSettings(AppConfig()).layout);

/** As janelas do painel, abertas ou não. */
const windows = computed(() => {
  if (!layout.value.dock) return [];
  return wm.widgets.value.filter(isWidgetDocked).map((w) => {
    const key = registry.widgets.find(({ widget }) => widget.type === w.wmType)
      ?.widget.trNameKey;
    return {
      wmId: w.wmId,
      type: w.wmType,
      open: w.wmWants === "show",
      name: key ? tGlobal(key) : w.wmType,
      icon: WIDGET_TYPE_ICONS[w.wmType],
      image: widgetImage(w.wmType),
    };
  });
});
const tabs = computed(() => windows.value.filter((w) => w.open));

watchAppNotices(
  () => overlayOpenedByHotkey.value,
  (notice) => {
    if (tabs.value.length) return;
    showToast({
      severity: notice.level === "info" ? "info" : "warn",
      summary: localize(notice.title, locale.value),
      detail: localize(notice.text, locale.value),
      life: 8000,
    });
  },
);

watchGameData(
  () => overlayOpenedByHotkey.value,
  (notice) => {
    // Com o painel na tela, a faixa dele já diz. O que só informa não interrompe ninguém.
    if (tabs.value.length || notice.kind === "updated") return;
    showToast({
      severity:
        notice.kind === "behind" || notice.kind === "app" ? "warn" : "info",
      summary: noticeTitle(notice, t),
      detail: t(`game_data.${notice.kind}.text`),
      life: 8000,
    });
  },
);

/**
 * Uma janela exclusiva aberta esconde o resto do overlay. Vinda do Ctrl+D, o painel some
 * junto; aberta de dentro do overlay do Shift+Space (a busca de item colado), o painel
 * fica onde estava.
 */
const exclusiveOpen = computed(() =>
  wm.widgets.value.some(
    (w) => w.wmZorder === "exclusive" && w.wmWants === "show",
  ),
);
/** Configurações abertas no overlay escondem o painel (um `v-show` de fora brigaria com o daqui). */
const settingsOpen = computed(() =>
  wm.widgets.value.some((w) => w.wmType === "settings" && w.wmWants === "show"),
);
const visible = computed(
  () =>
    tabs.value.length > 0 &&
    wm.active.value &&
    !xpEditing.value &&
    !settingsOpen.value &&
    (!exclusiveOpen.value || overlayOpenedByHotkey.value),
);

// Janela recém-aberta vira a aba ativa; fechando a ativa, vai para a última que sobrou.
watch(
  () => tabs.value.map((tab) => tab.wmId),
  (ids, previous = []) => {
    const opened = ids.find((id) => !previous.includes(id));
    if (opened != null) activeDockId.value = opened;
    else if (activeDockId.value == null || !ids.includes(activeDockId.value))
      activeDockId.value = ids.length ? ids[ids.length - 1] : null;
  },
  { immediate: true },
);

const body = ref<HTMLElement | null>(null);
const root = ref<HTMLElement | null>(null);
onMounted(() => {
  dockPanel.value = body.value;
  window.addEventListener("resize", readScreen);
  window.addEventListener("resize", measureMenu);
  nextTick(measureMenu).catch(() => undefined);
});
onBeforeUnmount(() => {
  if (measureRaf) cancelAnimationFrame(measureRaf);
  dockPanel.value = null;
  window.removeEventListener("resize", readScreen);
  window.removeEventListener("resize", measureMenu);
  menuObserver.disconnect();
  coversXp.value = false;
  document.documentElement.removeAttribute("data-ext-covers-xp");
});

/**
 * O menu do overlay fica fixo no canto; preso no mesmo lado, o painel começa logo abaixo
 * dele em vez de ficar por baixo dos botões. Guarda a borda de baixo do menu em px (0 = livre).
 */
const menuBottom = ref(0);
/**
 * O painel vai até a borda de baixo, por cima da faixa de experiência: ela some enquanto ele está
 * aberto e volta ao fechar o overlay.
 */
const coversXp = ref(false);
watch(coversXp, (covers) =>
  document.documentElement.toggleAttribute("data-ext-covers-xp", covers),
);
let measureRaf = 0;
const menuObserver = new ResizeObserver(() => measureMenu());
let observed: Array<Element | null> = [];
function measureMenuNow() {
  const menu = document.querySelector(MENU_SELECTOR);
  const xp = document.querySelector(XP_SELECTOR);
  if (menu !== observed[0] || xp !== observed[1]) {
    menuObserver.disconnect();
    observed = [menu, xp];
    for (const el of observed) if (el) menuObserver.observe(el);
  }
  const dock = root.value;
  if (!dock || !visible.value) {
    if (menuBottom.value !== 0) menuBottom.value = 0;
    if (coversXp.value !== false) coversXp.value = false;
    return;
  }
  const d = dock.getBoundingClientRect();
  const x = xp?.getBoundingClientRect();
  const nextCovers =
    !!x?.width &&
    x.left < d.right &&
    x.right > d.left &&
    x.bottom > d.top &&
    x.top > window.innerHeight * XP_ZONE;
  if (coversXp.value !== nextCovers) coversXp.value = nextCovers;
  if (!menu) {
    if (menuBottom.value !== 0) menuBottom.value = 0;
    return;
  }
  const m = menu.getBoundingClientRect();
  const nextBottom = Math.max(
    0,
    ...[m, stripBox.value]
      .filter(
        (box) =>
          box &&
          box.left < d.right &&
          box.right > d.left &&
          // Menu na metade de baixo da tela não empurra o painel.
          box.top < window.innerHeight / 2,
      )
      .map((box) => box!.bottom),
  );
  if (menuBottom.value !== nextBottom) menuBottom.value = nextBottom;
}
function measureMenu() {
  if (measureRaf) cancelAnimationFrame(measureRaf);
  measureRaf = requestAnimationFrame(() => {
    measureRaf = 0;
    measureMenuNow();
  });
}

function updateLayout(patch: Partial<typeof layout.value>) {
  const settings = getAddonSettings(AppConfig());
  setAddonSettings(AppConfig(), {
    ...settings,
    layout: { ...settings.layout, ...patch },
  });
}

/** Tira só a aba ativa do painel; ela volta pelo botão na própria janela. */
function undock() {
  if (activeDockId.value != null)
    wm.setFlag(activeDockId.value, UNDOCKED_FLAG, true);
}
function closeOthers() {
  const keep = activeDockId.value;
  for (const tab of tabs.value) {
    if (tab.wmId !== keep) wm.hide(tab.wmId);
  }
}
function switchSide() {
  updateLayout({
    dockSide: layout.value.dockSide === "right" ? "left" : "right",
    dockPos: null,
  });
}

/** Altura do painel solto, em % da tela. */
const DOCK_HEIGHT = 88;
/** Só a faixa de experiência abaixo desta parte da tela fica atrás do painel. */
const XP_ZONE = 0.8;
/** Soltar a menos disto da borda da tela prende o painel de novo na lateral. */
const SNAP_PERCENT = 5;
/** Quanto o mouse precisa andar para virar arrasto: um clique tremido não solta o painel. */
const DRAG_START_PX = 12;

/** Posição enquanto arrasta; ao soltar vai para as configurações. */
const dragPos = ref<{ x: number; y: number } | null>(null);
const pos = computed(() => dragPos.value ?? layout.value.dockPos);

const screen = ref({ width: window.innerWidth, height: window.innerHeight });
const readScreen = () =>
  (screen.value = { width: window.innerWidth, height: window.innerHeight });
/** Preso e sem largura escolhida: toda a largura que as janelas soltas e a coluna lateral deixam. */
const space = computed(() =>
  layout.value.dockFill && !pos.value && dragWidth.value == null
    ? (() => {
        const innerW = screen.value.width - 2 * edgePadding();
        const sideReserve = sideColumnWidth.value
          ? sideColumnWidth.value + 8
          : 0;
        const availW = Math.max(240, innerW - sideReserve);
        const raw = dockSpace({
          side: layout.value.dockSide,
          screen: {
            width: availW,
            height: screen.value.height - 2 * edgePadding(),
          },
          minWidth: Math.min(
            (tabWidth.value / 100) * screen.value.width,
            availW,
          ),
          menuBottom: Math.max(0, menuBottom.value - edgePadding()),
          ...(sideReserve ? { windows: [], band: 0 } : looseLayout.value),
        });
        return {
          ...raw,
          left:
            layout.value.dockSide === "right"
              ? raw.left + sideReserve
              : raw.left,
        };
      })()
    : null,
);

const dockStyle = computed(() => {
  const style: Record<string, string> = { width: `${width.value}vw` };
  const edge = edgePadding();
  const bottomEdge =
    edge + (decisorHeight.value ? decisorHeight.value + 12 : 0);
  if (space.value) {
    style.width = `${space.value.width}px`;
    style.left = `${space.value.left + edge}px`;
  } else if (!pos.value) style[layout.value.dockSide] = `${edge}px`;
  if (pos.value) {
    // Mesmo com a largura mudando ao abrir uma aba, o painel não sai da tela.
    style.left = `min(${pos.value.x}vw, ${100 - width.value}vw)`;
    // Nem fica por baixo do menu, onde a barra de arrastar sumiria.
    const top = `max(min(${pos.value.y}vh, ${100 - DOCK_HEIGHT}vh), ${menuBottom.value ? Math.ceil(menuBottom.value) + 6 : 0}px)`;
    style.top = top;
    style.height = `min(${DOCK_HEIGHT}vh, calc(100vh - ${top} - ${bottomEdge}px))`;
  } else {
    const top = space.value
      ? space.value.top + edge
      : menuBottom.value
        ? menuBottom.value + 6
        : edge;
    style.top = `${Math.ceil(top)}px`;
    style.bottom = `${bottomEdge}px`;
  }
  return style;
});

/**
 * Arrasta o painel pelo espaço vazio da barra das abas. Solto encostado numa borda
 * lateral, ele volta a ficar preso naquele lado.
 */
function startMove(e: MouseEvent) {
  if (e.button !== 0 || e.target !== e.currentTarget) return;
  e.preventDefault();
  const panel = (e.currentTarget as HTMLElement).closest(".ext-dock");
  if (!panel) return;
  const rect = panel.getBoundingClientRect();
  const vw = window.innerWidth / 100;
  const vh = window.innerHeight / 100;
  const offsetX = e.clientX - rect.left;
  const offsetY = e.clientY - rect.top;
  function move(ev: MouseEvent) {
    const walked = Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY);
    if (!dragPos.value && walked < DRAG_START_PX) return;
    const x = (ev.clientX - offsetX) / vw;
    const y = (ev.clientY - offsetY) / vh;
    dragPos.value = {
      x: Math.round(Math.min(100 - width.value, Math.max(0, x)) * 10) / 10,
      y: Math.round(Math.min(100 - DOCK_HEIGHT, Math.max(0, y)) * 10) / 10,
    };
  }
  function end() {
    document.removeEventListener("mousemove", move);
    document.removeEventListener("mouseup", end);
    const dropped = dragPos.value;
    dragPos.value = null;
    if (!dropped) return;
    if (dropped.x <= SNAP_PERCENT) {
      updateLayout({ dockSide: "left", dockPos: null });
    } else if (dropped.x + width.value >= 100 - SNAP_PERCENT) {
      updateLayout({ dockSide: "right", dockPos: null });
    } else {
      updateLayout({ dockPos: dropped });
    }
  }
  document.addEventListener("mousemove", move);
  document.addEventListener("mouseup", end);
}

/** A maior largura entre as abas abertas, em % da tela: trocar de aba não mexe no painel. */
const tabWidth = computed(() =>
  Math.max(0, ...tabs.value.map((tab) => dockTabWidth(tab.type))),
);

/**
 * Largura em % da tela, quando não ocupa tudo: a maior entre a das abas abertas e a mínima do usuário. Enquanto
 * arrasta a borda vale o arrasto; ao soltar ele vira a nova mínima.
 */
const dragWidth = ref<number | null>(null);
const width = computed(
  () => dragWidth.value ?? Math.max(layout.value.dockWidth, tabWidth.value),
);

function startResize(e: MouseEvent) {
  const onePercent = window.innerWidth / 100;
  const startX = e.clientX;
  const startWidth =
    (root.value?.getBoundingClientRect().width ?? 0) / onePercent;
  // Preso à direita a borda de arrasto fica à esquerda; solto ou à esquerda, à direita.
  const direction = !pos.value && layout.value.dockSide === "right" ? -1 : 1;
  function move(ev: MouseEvent) {
    const next = startWidth + (direction * (ev.clientX - startX)) / onePercent;
    dragWidth.value = Math.round(
      Math.min(DOCK_WIDTH_LIMITS.max, Math.max(DOCK_WIDTH_LIMITS.min, next)),
    );
  }
  function end() {
    document.removeEventListener("mousemove", move);
    document.removeEventListener("mouseup", end);
    if (dragWidth.value != null)
      updateLayout(
        // Puxada até o fim da tela, volta a ocupar tudo.
        dragWidth.value >= DOCK_WIDTH_LIMITS.max
          ? { dockFill: true }
          : { dockFill: false, dockWidth: dragWidth.value },
      );
    dragWidth.value = null;
  }
  document.addEventListener("mousemove", move);
  document.addEventListener("mouseup", end);
}

// Mudou de lado, de largura, de aba ou o menu foi movido: mede de novo.
watch(
  () => [
    layout.value.dockSide,
    layout.value.dockPos,
    width.value,
    space.value,
    edgePadding(),
    visible.value,
    stripBox.value,
    decisorHeight.value,
    sideColumnWidth.value,
    (
      wm.widgets.value.find((w) => w.wmType === "menu") as
        WidgetMenu | undefined
    )?.anchor,
    wm.widgets.value
      .filter((w) => w.wmType === "experience-tracker")
      .map((w) => [w.wmWants, (w as WidgetMenu).anchor]),
  ],
  () => nextTick(measureMenu).catch(() => undefined),
  { deep: true },
);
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
.ext-dock__action {
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  margin-bottom: 0.25rem;
  border-radius: var(--ext-radius);
  color: var(--ext-muted);
  font-size: 0.8rem;
}
.ext-dock__action:hover {
  background: var(--ext-panel-raised);
  color: var(--ext-gold);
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
