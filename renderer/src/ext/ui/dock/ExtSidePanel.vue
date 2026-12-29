<template>
  <aside
    v-show="visible"
    ref="root"
    class="ext-theme ext-side-panel"
    :class="`ext-side-panel--${side}`"
    :style="panelStyle"
  >
    <AppWindowFrame class="ext-side-panel__frame">
      <div class="ext-side-panel__inner">
        <!-- Seletor agrupado dos widgets de apoio no topo da coluna lateral -->
        <nav
          v-if="switcherGroups.length"
          class="ext-side-panel__switcher"
          :aria-label="t('side_panel.layer_tag')"
        >
          <div
            v-for="entry in switcherGroups"
            :key="entry.group"
            class="ext-side-panel__sgroup"
            :title="t(`decisor.groups.${entry.group}`)"
          >
            <div
              v-for="item in entry.items"
              :key="item.wmId"
              class="ext-side-panel__sslot"
              :class="{
                'ext-side-panel__sslot--confirm': confirmId === item.wmId,
              }"
              @mouseleave="confirmId = null"
            >
              <AppItemSlot
                button
                :image="item.image"
                :icon="item.icon ?? 'windows'"
                :active="item.focused"
                :danger="confirmId === item.wmId"
                :label="item.label"
                @click="toggleSideWidget(wm, item.wmId)"
              />
              <span
                v-if="item.shown && !item.focused"
                class="ext-side-panel__dot"
                aria-hidden="true"
              />
              <button
                v-if="item.removable"
                type="button"
                class="ext-side-panel__remove"
                :title="removeLabel(item)"
                :aria-label="removeLabel(item)"
                @click="removeWidget(item.wmId)"
              >
                <AppIcon :name="confirmId === item.wmId ? 'trash' : 'close'" />
              </button>
            </div>
          </div>
        </nav>

        <header v-if="activeMeta" class="ext-side-panel__head">
          <img
            v-if="activeMeta.image"
            :src="activeMeta.image"
            class="ext-side-panel__art"
            alt=""
          />
          <AppIcon
            v-else
            :name="activeMeta.icon ?? 'windows'"
            class="ext-side-panel__icon"
          />
          <div class="ext-side-panel__title-wrap">
            <h3>{{ activeMeta.name }}</h3>
            <span class="ext-side-panel__tag">{{
              t("side_panel.layer_tag")
            }}</span>
          </div>
          <div class="ext-side-panel__actions">
            <AppButton
              small
              icon-only
              icon="pushpin"
              :label="t(sidePinned ? 'side_panel.unpin' : 'side_panel.pin')"
              :variant="sidePinned ? 'primary' : 'ghost'"
              @click="setSidePinned(!sidePinned)"
            />
            <AppButton
              v-if="activeEditMode"
              small
              icon-only
              icon="edit"
              :label="t('side_panel.edit')"
              :variant="isInlineEditing ? 'primary' : 'ghost'"
              @click="toggleEdit"
            />
            <AppButton
              small
              icon-only
              icon="external"
              :label="t('side_panel.undock')"
              variant="ghost"
              @click="undock"
            />
            <AppButton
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
    </AppWindowFrame>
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
import { AppConfig } from "../../adapters/ee2/config";
import type {
  Widget,
  WidgetManager,
  WidgetMenu,
} from "../../adapters/ee2/overlay";
import { registry } from "../../adapters/ee2/widget-registry";
import {
  edgePadding,
  getAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { overlayLayoutFor } from "../../core/layout/overlay-layout";
import { AppButton, AppWindowFrame, AppIcon, AppItemSlot } from "../components";
import { useExtI18n } from "../i18n";
import { xpEditing } from "../leveling/xp-edit-store";
import { offerUndo } from "../toast/toast-store";
import { MENU_SELECTOR } from "./beside-menu";
import { groupForDecisor, isSideWidgetType } from "./decisor-groups";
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
  setSidePinned,
  sideCollapsed,
  sideColumnWidth,
  sideEditingId,
  sideMeta,
  sidePanel,
  sidePinned,
  toggleSideWidget,
} from "./side-store";
import { isDefaultTitle, WIDGET_TYPE_ICONS, widgetImage } from "./widget-icons";

/** Coluna vertical oposta ao ExtDock que exibe o widget de apoio focado e seus seletores no topo. */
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

const switcherItems = computed(() =>
  wm.widgets.value
    .filter(
      (w) =>
        !w.wmFlags.includes("menu::skip") &&
        w.wmZorder !== "exclusive" &&
        isSideWidgetType(w.wmType),
    )
    .map((w) => {
      const spec = registry.widgets.find(
        ({ widget }) => widget.type === w.wmType,
      )?.widget;
      const shown = w.wmWants === "show";
      const focused =
        shown && !sideCollapsed.value && activeSideId.value === w.wmId;
      const name = nameOf(w);
      return {
        wmId: w.wmId,
        wmType: w.wmType,
        name,
        label: name,
        icon: WIDGET_TYPE_ICONS[w.wmType],
        image: widgetImage(w.wmType),
        removable: spec?.instances === "multi",
        shown,
        focused,
      };
    }),
);

const switcherGroups = computed(() =>
  groupForDecisor(switcherItems.value, (item) => item.wmType),
);

const confirmId = ref<number | null>(null);
function removeLabel(item: { wmId: number; name: string }) {
  return confirmId.value === item.wmId
    ? t("widget_menu.remove_confirm")
    : t("widget_menu.remove", [item.name]);
}
function removeWidget(wmId: number) {
  if (confirmId.value !== wmId) {
    confirmId.value = wmId;
    return;
  }
  confirmId.value = null;
  const before = AppConfig().widgets;
  wm.remove(wmId);
  offerUndo("widget", () => (AppConfig().widgets = before));
}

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

// Auto-recolhe a coluna lateral quando está vazia e o usuário não fixou.
function isSideWidgetEmpty(widget: Widget | undefined): boolean {
  if (!widget) return true;
  if (widget.wmType === "item-search") {
    const w = widget as Widget & { ocrGemsKey?: unknown; items?: unknown[] };
    return Array.isArray(w.items) && w.items.length === 0;
  }
  if (widget.wmType === "stash-search") {
    const w = widget as Widget & { entries?: unknown[] };
    return Array.isArray(w.entries) && w.entries.length === 0;
  }
  return false;
}
let autoCollapsedOnce = false;
watch(
  () => [overlayOpenedByHotkey.value, sideWidgets.value.length] as const,
  ([open, count]) => {
    if (!open || !count || autoCollapsedOnce || sidePinned.value) return;
    autoCollapsedOnce = true;
    const current =
      sideWidgets.value.find((w) => w.wmId === activeSideId.value) ??
      sideWidgets.value[0];
    if (isSideWidgetEmpty(current)) sideCollapsed.value = true;
  },
  { immediate: true },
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

let sideRaf = 0;
const menuObserver = new ResizeObserver(() => scheduleMeasure());
let observedMenu: Element | null = null;

function scheduleMeasure() {
  if (sideRaf) cancelAnimationFrame(sideRaf);
  sideRaf = requestAnimationFrame(() => {
    sideRaf = 0;
    measureMenu();
    publishWidth();
  });
}

function measureMenu() {
  const menu = document.querySelector(MENU_SELECTOR);
  if (menu !== observedMenu) {
    if (observedMenu) menuObserver.unobserve(observedMenu);
    if (menu) menuObserver.observe(menu);
    observedMenu = menu;
  }
  if (!menu || !visible.value) {
    if (menuBottom.value !== 0) menuBottom.value = 0;
    return;
  }
  const m = menu.getBoundingClientRect();
  const s = stripBox.value;
  const next = Math.max(
    0,
    ...[m, s]
      .filter((box) => box && box.top < window.innerHeight / 2)
      .map((box) => box!.bottom),
  );
  if (menuBottom.value !== next) menuBottom.value = next;
}

function publishWidth() {
  if (!visible.value || !root.value) {
    if (sideColumnWidth.value !== 0) sideColumnWidth.value = 0;
    return;
  }
  const width = Math.round(root.value.getBoundingClientRect().width);
  const next = width > 0 ? width : layoutSpec.value.sideWidth;
  if (sideColumnWidth.value !== next) sideColumnWidth.value = next;
}

const panelStyle = computed(() => {
  const edge = edgePadding();
  const top = menuBottom.value ? Math.ceil(menuBottom.value) + 6 : edge;
  const bottom = edge + (decisorHeight.value ? decisorHeight.value + 12 : 0);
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
  if (sideRaf) cancelAnimationFrame(sideRaf);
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
.ext-side-panel__switcher {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-frame-pad);
  border-bottom: 1px solid var(--ext-line);
  background: var(--ext-well);
  overflow-x: auto;
  flex-shrink: 0;
}
.ext-side-panel__sgroup {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  flex-shrink: 0;
}
.ext-side-panel__sgroup + .ext-side-panel__sgroup {
  padding-left: var(--ext-space-2);
  border-left: 1px solid var(--ext-line);
}
.ext-side-panel__sslot {
  position: relative;
}
.ext-side-panel__dot {
  position: absolute;
  right: 2px;
  bottom: 2px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--ext-verdict-run);
  pointer-events: none;
}
.ext-side-panel__remove {
  position: absolute;
  top: -0.35rem;
  right: -0.35rem;
  display: none;
  place-items: center;
  width: 1rem;
  height: 1rem;
  border: 1px solid var(--ext-field-line);
  border-radius: 50%;
  background: var(--ext-panel);
  color: var(--ext-muted);
  font-size: 0.625rem;
}
.ext-side-panel__sslot:hover .ext-side-panel__remove,
.ext-side-panel__remove:focus-visible {
  display: grid;
}
.ext-side-panel__sslot--confirm .ext-side-panel__remove {
  display: grid;
  border-color: var(--ext-verdict-skip);
  background: var(--ext-verdict-skip);
  color: var(--ext-bg);
}
.ext-side-panel__head {
  container-type: inline-size;
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-space-3) var(--ext-frame-pad);
  border-bottom: 1px solid var(--ext-line);
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--ext-panel-raised) 85%, transparent),
    transparent
  );
  flex-shrink: 0;
}
@container (max-width: 22.5rem) {
  .ext-side-panel__tag {
    display: none;
  }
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
  display: flex;
  flex: 1;
  align-items: baseline;
  gap: var(--ext-space-2);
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
.ext-side-panel__tag {
  flex-shrink: 0;
  padding: 0 0.35rem;
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  color: var(--ext-muted);
  font-size: 0.65rem;
  line-height: 1.35;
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
.ext-side__body .ext-float > header:has(> h2:only-child),
.ext-side__body .ext-banner {
  display: none;
}
</style>
