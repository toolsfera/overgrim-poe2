<template>
  <aside
    v-show="visible"
    ref="root"
    class="ext-theme ext-side-panel"
    :class="`ext-side-panel--${side}`"
    :style="panelStyle"
  >
    <ExtFrame class="ext-side-panel__frame">
      <div class="ext-side-panel__inner">
        <header v-if="activeMeta" class="ext-side-panel__head">
          <img
            v-if="activeMeta.image"
            :src="activeMeta.image"
            class="ext-side-panel__art"
            alt=""
          />
          <ExtIcon
            v-else
            :name="activeMeta.icon ?? 'windows'"
            class="ext-side-panel__icon"
          />
          <div class="ext-side-panel__title-wrap">
            <h3>{{ activeMeta.name }}</h3>
          </div>
          <div class="ext-side-panel__actions">
            <ExtButton
              v-if="activeEditMode"
              small
              icon-only
              icon="edit"
              :label="t('side_panel.edit')"
              :variant="isInlineEditing ? 'primary' : 'ghost'"
              @click="toggleEdit"
            />
            <ExtButton
              small
              icon-only
              icon="external"
              :label="t('side_panel.undock')"
              variant="ghost"
              @click="undock"
            />
            <ExtButton
              small
              icon-only
              icon="close"
              :label="t('side_panel.hide')"
              variant="ghost"
              @click="sideCollapsed = true"
            />
          </div>
        </header>
        <div ref="body" class="ext-side__body" />
      </div>
    </ExtFrame>
  </aside>
</template>

<script setup lang="ts">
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
import type {
  Widget,
  WidgetManager,
  WidgetMenu,
} from "@/web/overlay/interfaces";
import { registry } from "@/web/overlay/widget-registry";
import {
  edgePadding,
  getAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { overlayLayoutFor } from "../../core/layout/overlay-layout";
import { ExtButton, ExtFrame, ExtIcon } from "../components";
import { useExtI18n } from "../i18n";
import { xpEditing } from "../leveling/xp-edit-store";
import { MENU_SELECTOR } from "./beside-menu";
import {
  activeDockId,
  dockTabWidth,
  overlayOpenedByHotkey,
  stripBox,
  UNDOCKED_FLAG,
} from "./dock-store";
import {
  activeSideId,
  decisorHeight,
  isWidgetSided,
  sideCollapsed,
  sideColumnWidth,
  sideEditingId,
  sideMeta,
  sidePanel,
} from "./side-store";
import { isDefaultTitle, WIDGET_TYPE_ICONS, widgetImage } from "./widget-icons";

/** Coluna vertical oposta ao ExtDock que exibe o widget de apoio focado em O Decisor. */
const wm = inject<WidgetManager>("wm")!;
const { t } = useExtI18n();
const { t: tGlobal } = useI18n();

const layout = computed(() => getAddonSettings(AppConfig()).layout);
const side = computed(() =>
  layout.value.dockSide === "left" ? "right" : "left",
);

const screen = ref({ width: window.innerWidth, height: window.innerHeight });
const readScreen = () =>
  (screen.value = { width: window.innerWidth, height: window.innerHeight });
const layoutSpec = computed(() => overlayLayoutFor(screen.value));

const sideWidgets = computed(() => {
  if (!layout.value.dock) return [];
  return wm.widgets.value.filter(
    (w) => w.wmWants === "show" && isWidgetSided(w),
  );
});

const exclusiveOpen = computed(() =>
  wm.widgets.value.some(
    (w) => w.wmZorder === "exclusive" && w.wmWants === "show",
  ),
);
const settingsOpen = computed(() =>
  wm.widgets.value.some((w) => w.wmType === "settings" && w.wmWants === "show"),
);

const visible = computed(
  () =>
    layout.value.dock &&
    sideWidgets.value.length > 0 &&
    !sideCollapsed.value &&
    wm.active.value &&
    overlayOpenedByHotkey.value &&
    !xpEditing.value &&
    !settingsOpen.value &&
    (!exclusiveOpen.value || overlayOpenedByHotkey.value),
);

// Widget recém-aberto vira o ativo; fechando o ativo, passa para o último que sobrou.
watch(
  () => sideWidgets.value.map((w) => w.wmId),
  (ids, previous = []) => {
    const opened = ids.find((id) => !previous.includes(id));
    if (opened != null) {
      activeSideId.value = opened;
      sideCollapsed.value = false;
    } else if (
      activeSideId.value == null ||
      !ids.includes(activeSideId.value)
    ) {
      activeSideId.value = ids.length ? ids[ids.length - 1] : null;
      sideEditingId.value = null;
    }
  },
  { immediate: true },
);

// Em notebooks estreitos (<= 1400px), abas de tabela larga recolhem a coluna lateral sozinhas.
watch(activeDockId, (id) => {
  if (!layoutSpec.value.narrowWidth || id == null) return;
  const tab = wm.widgets.value.find((w) => w.wmId === id);
  if (tab && dockTabWidth(tab.wmType) >= 60) {
    sideCollapsed.value = true;
  }
});

function nameOf(widget: Widget): string {
  const trKey = registry.widgets.find(
    ({ widget: spec }) => spec.type === widget.wmType,
  )?.widget.trNameKey;
  const typeName = trKey ? tGlobal(trKey) : widget.wmType;
  const own = widget.wmTitle.replace(/^\{icon=[^}]+\}\s*/, "");
  return own && !isDefaultTitle(widget.wmType, own) ? own : typeName;
}

const activeWidget = computed(() =>
  sideWidgets.value.find((w) => w.wmId === activeSideId.value),
);

const activeMeta = computed(() => {
  const w = activeWidget.value;
  if (!w) return null;
  return {
    wmId: w.wmId,
    name: nameOf(w),
    icon: WIDGET_TYPE_ICONS[w.wmType],
    image: widgetImage(w.wmType),
  };
});

const activeEditMode = computed(() =>
  activeWidget.value
    ? sideMeta.value[activeWidget.value.wmId]?.editMode
    : undefined,
);
const isInlineEditing = computed(
  () =>
    activeWidget.value != null &&
    sideEditingId.value === activeWidget.value.wmId,
);

function toggleEdit() {
  const w = activeWidget.value;
  if (!w) return;
  if (activeEditMode.value === "inline") {
    sideEditingId.value = sideEditingId.value === w.wmId ? null : w.wmId;
    return;
  }
  const settings = wm.widgets.value.find((item) => item.wmType === "settings");
  if (activeEditMode.value === "settings" && settings) {
    wm.setFlag(settings.wmId, `settings::widget=${w.wmId}`, true);
    wm.show(settings.wmId);
  }
}

function undock() {
  const w = activeWidget.value;
  if (!w) return;
  if (sideEditingId.value === w.wmId) sideEditingId.value = null;
  wm.setFlag(w.wmId, UNDOCKED_FLAG, true);
}

const body = ref<HTMLElement | null>(null);
const root = ref<HTMLElement | null>(null);
const menuBottom = ref(0);

const menuObserver = new ResizeObserver(() => {
  measureMenu();
  publishWidth();
});
let observedMenu: Element | null = null;

function measureMenu() {
  const menu = document.querySelector(MENU_SELECTOR);
  if (menu !== observedMenu) {
    if (observedMenu) menuObserver.unobserve(observedMenu);
    if (menu) menuObserver.observe(menu);
    observedMenu = menu;
  }
  if (!menu || !visible.value) {
    menuBottom.value = 0;
    return;
  }
  const m = menu.getBoundingClientRect();
  const s = stripBox.value;
  menuBottom.value = Math.max(
    0,
    ...[m, s]
      .filter((box) => box && box.top < window.innerHeight / 2)
      .map((box) => box!.bottom),
  );
}

function publishWidth() {
  if (!visible.value || !root.value) {
    sideColumnWidth.value = 0;
    return;
  }
  const width = Math.round(root.value.getBoundingClientRect().width);
  sideColumnWidth.value = width > 0 ? width : layoutSpec.value.sideWidth;
}

const panelStyle = computed(() => {
  const edge = edgePadding();
  const top = menuBottom.value ? Math.ceil(menuBottom.value) + 6 : edge;
  const bottom = edge + (decisorHeight.value ? decisorHeight.value + 6 : 0);
  return {
    [side.value]: `${edge}px`,
    top: `${top}px`,
    bottom: `${bottom}px`,
    width: `${layoutSpec.value.sideWidth}px`,
  };
});

onMounted(() => {
  sidePanel.value = body.value;
  window.addEventListener("resize", readScreen);
  window.addEventListener("resize", measureMenu);
  window.addEventListener("resize", publishWidth);
  if (root.value) menuObserver.observe(root.value);
  nextTick(() => {
    measureMenu();
    publishWidth();
  }).catch(() => undefined);
});

onBeforeUnmount(() => {
  sidePanel.value = null;
  sideColumnWidth.value = 0;
  window.removeEventListener("resize", readScreen);
  window.removeEventListener("resize", measureMenu);
  window.removeEventListener("resize", publishWidth);
  menuObserver.disconnect();
});

watch(
  () => [
    visible.value,
    layout.value.dockSide,
    layoutSpec.value.sideWidth,
    decisorHeight.value,
    edgePadding(),
    stripBox.value,
    (
      wm.widgets.value.find((w) => w.wmType === "menu") as
        WidgetMenu | undefined
    )?.anchor,
  ],
  () =>
    nextTick(() => {
      measureMenu();
      publishWidth();
    }).catch(() => undefined),
  { deep: true },
);
</script>

<style scoped>
.ext-side-panel {
  position: absolute;
  z-index: 1;
  display: flex;
}
.ext-side-panel__frame {
  display: flex;
  width: 100%;
  height: 100%;
}
.ext-side-panel__inner {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 0;
  background: var(--ext-panel-surface);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
.ext-side-panel__head {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-row);
  border-bottom: 1px solid var(--ext-line);
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--ext-panel-raised) 85%, transparent),
    transparent
  );
  flex-shrink: 0;
}
.ext-side-panel__art {
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
  flex-shrink: 0;
}
.ext-side-panel__icon {
  color: var(--ext-gold);
  flex-shrink: 0;
}
.ext-side-panel__title-wrap {
  flex: 1;
  min-width: 0;
}
.ext-side-panel__title-wrap h3 {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-box) / 1.15 var(--ext-font-display);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ext-side-panel__actions {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  flex-shrink: 0;
}
.ext-side__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
}
</style>

<style>
.ext-side__body .ext-sided,
.ext-side__body .ext-frame--docked {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  min-width: 0;
  width: 100%;
}
.ext-side__body .ext-sided .ext-frame--docked > * {
  box-sizing: border-box;
  flex: 0 0 auto;
  align-content: start;
  width: 100% !important;
  max-width: none !important;
  max-height: none !important;
  overflow: visible !important;
  border: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}
.ext-side__body .ext-float > header:has(> h2:only-child) {
  display: none;
}
</style>
