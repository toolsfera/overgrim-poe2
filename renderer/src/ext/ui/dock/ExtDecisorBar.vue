<template>
  <footer
    v-show="visible"
    ref="root"
    class="ext-theme ext-decisor"
    :class="`ext-decisor--${layoutSpec.tier}`"
    :style="barStyle"
  >
    <ExtFrame class="ext-decisor__frame">
      <div class="ext-decisor__bar">
        <div class="ext-decisor__groups">
          <section
            v-for="entry in groups"
            :key="entry.group"
            class="ext-decisor__group"
          >
            <div v-if="layoutSpec.showDecisorHeaders" class="ext-decisor__head">
              <strong>{{ t(`decisor.groups.${entry.group}`) }}</strong>
              <span>{{ entry.items.length }}</span>
            </div>
            <div class="ext-decisor__items">
              <div
                v-for="item in entry.items"
                :key="item.wmId"
                class="ext-decisor__slot"
                :class="{
                  'ext-decisor__slot--confirm': confirmId === item.wmId,
                }"
                @mouseleave="confirmId = null"
              >
                <button
                  type="button"
                  class="ext-chip ext-decisor__mini"
                  :class="{
                    'ext-decisor__mini--active': item.focused,
                    'ext-decisor__mini--open': item.shown && !item.focused,
                  }"
                  :aria-pressed="item.focused"
                  :title="item.name"
                  @click="toggleSideWidget(wm, item.wmId)"
                >
                  <img
                    v-if="item.image"
                    :src="item.image"
                    class="ext-decisor__art"
                    alt=""
                  />
                  <ExtIcon
                    v-else
                    :name="item.icon ?? 'windows'"
                    class="ext-decisor__icon"
                  />
                  <span class="ext-decisor__text">
                    <span class="ext-decisor__title">{{ item.name }}</span>
                    <span
                      v-if="layoutSpec.showDecisorSubs"
                      class="ext-decisor__sub"
                      >{{ item.subtitle }}</span
                    >
                  </span>
                  <span
                    v-if="item.shown"
                    class="ext-decisor__dot"
                    :class="{ 'ext-decisor__dot--focus': item.focused }"
                    aria-hidden="true"
                  />
                </button>
                <button
                  v-if="item.removable"
                  type="button"
                  class="ext-decisor__remove"
                  :title="removeLabel(item)"
                  :aria-label="removeLabel(item)"
                  @click="removeWidget(item.wmId)"
                >
                  <ExtIcon
                    :name="confirmId === item.wmId ? 'trash' : 'close'"
                  />
                </button>
              </div>
            </div>
          </section>
        </div>

        <section class="ext-decisor__hud">
          <div v-if="layoutSpec.showDecisorHeaders" class="ext-decisor__head">
            <strong>{{ t("decisor.hud_shortcuts") }}</strong>
          </div>
          <div class="ext-decisor__hud-actions">
            <ExtSlot
              v-for="pin in pinWidgets"
              :key="pin.wmId"
              button
              :image="pin.image"
              :icon="pin.icon"
              :active="pin.on"
              :label="pin.name"
              @click="togglePin(pin)"
            />
            <ExtSlot
              button
              icon="pushpin"
              :active="pinning"
              :label="t(pinning ? 'pins.close' : 'pins.open')"
              @click="pinning = !pinning"
            />
            <ExtSlot
              button
              icon="windows"
              :label="t('widget_menu.organize')"
              @click="organizeWindows"
            />
            <ExtSlot
              button
              :image="skinIconUrl(activeSkinId, 'hud-switch')"
              :active="onlyFixed"
              :label="t(onlyFixed ? 'hud.back' : 'hud.only_fixed')"
              @click="onlyFixed = !onlyFixed"
            />
            <ExtSlot
              button
              :image="skinIconUrl(activeSkinId, 'hud-move')"
              :active="movingHud"
              :label="t(movingHud ? 'hud.move_done' : 'hud.move')"
              @click="movingHud = !movingHud"
            />
          </div>
        </section>
      </div>
    </ExtFrame>

    <div
      v-if="pinning"
      class="ext-decisor__pop ext-decisor__pop--end"
      :style="{ '--pop-room': `${popRoom}px` }"
    >
      <PinnedPicker :name-of="nameOf" />
    </div>
    <Teleport v-if="pinning" to="#overlay-window">
      <div class="ext-decisor-shade" @click="pinning = false" />
    </Teleport>
  </footer>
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
import type { Widget, WidgetManager } from "@/web/overlay/interfaces";
import { registry } from "@/web/overlay/widget-registry";
import {
  edgePadding,
  getAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { overlayLayoutFor } from "../../core/layout/overlay-layout";
import { skinIconUrl } from "../../core/skins/skins";
import { ExtFrame, ExtIcon, ExtSlot } from "../components";
import { useDialog } from "../composables/use-dialog";
import { useLeaveOverlay } from "../composables/use-leave-overlay";
import { movingHud, onlyFixed } from "../hud/hud-mode";
import { isPinKind, isPinned, pinWidget } from "../hud/pinned-widgets";
import PinnedPicker from "../hud/PinnedPicker.vue";
import { useExtI18n } from "../i18n";
import { organizeWindows } from "../layout/window-magnet";
import { xpEditing } from "../leveling/xp-edit-store";
import { activeSkinId } from "../theme/use-skin";
import { offerUndo } from "../toast/toast-store";
import { groupForDecisor, isSideWidgetType } from "./decisor-groups";
import { overlayOpenedByHotkey } from "./dock-store";
import {
  activeSideId,
  decisorHeight,
  sideCollapsed,
  toggleSideWidget,
} from "./side-store";
import { isDefaultTitle, WIDGET_TYPE_ICONS, widgetImage } from "./widget-icons";

/** Rodapé compacto O Decisor: grupos de widgets de apoio + atalhos com ícones do HUD. */
const wm = inject<WidgetManager>("wm")!;
const { t } = useExtI18n();
const { t: tGlobal } = useI18n();

const layout = computed(() => getAddonSettings(AppConfig()).layout);
const screen = ref({ width: window.innerWidth, height: window.innerHeight });
const readScreen = () =>
  (screen.value = { width: window.innerWidth, height: window.innerHeight });
const layoutSpec = computed(() => overlayLayoutFor(screen.value));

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
    wm.active.value &&
    overlayOpenedByHotkey.value &&
    !xpEditing.value &&
    !settingsOpen.value &&
    (!exclusiveOpen.value || overlayOpenedByHotkey.value),
);

function nameOf(type: string, widget?: Widget): string {
  const spec = registry.widgets.find((w) => w.widget.type === type);
  const typeName = tGlobal(spec?.widget.trNameKey ?? type);
  const own = widget?.wmTitle.replace(/^\{icon=[^}]+\}\s*/, "");
  return own && !isDefaultTitle(type, own) ? own : typeName;
}

function subtitleOf(widget: Widget): string {
  if (widget.wmType === "stash-search") {
    const entries = (widget as Widget & { entries?: unknown[] }).entries;
    if (Array.isArray(entries)) {
      return t("decisor.entries", [entries.length], entries.length);
    }
  }
  return widget.wmWants === "show" ? t("decisor.open") : t("decisor.hidden");
}

const sideItems = computed(() =>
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
      return {
        wmId: w.wmId,
        wmType: w.wmType,
        name: nameOf(w.wmType, w),
        subtitle: subtitleOf(w),
        icon: WIDGET_TYPE_ICONS[w.wmType],
        image: widgetImage(w.wmType),
        removable: spec?.instances === "multi",
        shown,
        focused,
      };
    }),
);

const groups = computed(() =>
  groupForDecisor(sideItems.value, (item) => item.wmType),
);

const pinWidgets = computed(() =>
  wm.widgets.value.filter(isPinKind).map((w) => ({
    wmId: w.wmId,
    name:
      w.wmType === "experience-tracker" ? t("pins.area") : nameOf(w.wmType, w),
    icon: WIDGET_TYPE_ICONS[w.wmType] ?? "pin",
    image: widgetImage(w.wmType),
    on: isPinned(w),
  })),
);

function togglePin(pin: { wmId: number; on: boolean }) {
  if (pin.on) wm.hide(pin.wmId);
  else pinWidget(wm, pin.wmId);
}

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

const pinning = ref(false);
const popRoom = computed(() =>
  Math.max(220, screen.value.height - decisorHeight.value - 48),
);
useLeaveOverlay(() => (pinning.value = false));
useDialog(
  () => pinning.value,
  () => (pinning.value = false),
);

const root = ref<HTMLElement | null>(null);
const barStyle = computed(() => {
  const edge = edgePadding();
  return {
    bottom: `${edge}px`,
    maxWidth: `calc(100vw - ${2 * edge}px)`,
  };
});

function publishHeight() {
  if (!visible.value || !root.value) {
    decisorHeight.value = 0;
    return;
  }
  decisorHeight.value = Math.ceil(root.value.getBoundingClientRect().height);
}

const observer = new ResizeObserver(publishHeight);
onMounted(() => {
  window.addEventListener("resize", readScreen);
  if (root.value) observer.observe(root.value);
  nextTick(publishHeight).catch(() => undefined);
});
onBeforeUnmount(() => {
  decisorHeight.value = 0;
  window.removeEventListener("resize", readScreen);
  observer.disconnect();
});
watch(
  () => [
    visible.value,
    layoutSpec.value.tier,
    groups.value.length,
    sideItems.value.length,
    edgePadding(),
  ],
  () => nextTick(publishHeight).catch(() => undefined),
);
</script>

<style scoped>
.ext-decisor {
  position: absolute;
  left: 50%;
  z-index: 20;
  display: flex;
  width: fit-content;
  transform: translateX(-50%);
}
.ext-decisor__frame {
  display: flex;
  width: fit-content;
  max-width: 100%;
}
.ext-decisor__bar {
  display: flex;
  align-items: stretch;
  gap: var(--ext-space-2);
  width: auto;
  max-width: 100%;
  padding: var(--ext-space-1) var(--ext-space-2);
  background: var(--ext-panel-surface);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
  overflow: hidden;
}
.ext-decisor__groups {
  display: flex;
  flex: 0 1 auto;
  align-items: stretch;
  gap: var(--ext-space-2);
  min-width: 0;
  overflow-x: auto;
}
.ext-decisor__group {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  gap: var(--ext-space-1);
  padding: var(--ext-pad-chip);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-decisor__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
  color: var(--ext-muted);
  font-size: 0.7rem;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  line-height: 1;
}
.ext-decisor__head strong {
  color: var(--ext-gold);
  font-weight: normal;
  font-family: var(--ext-font-display);
}
.ext-decisor__items {
  display: flex;
  flex: 1;
  align-items: stretch;
  gap: var(--ext-space-1);
}
.ext-decisor__slot {
  position: relative;
  display: flex;
  flex: 0 0 auto;
}
.ext-decisor__mini {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  min-width: 7.75rem;
  max-width: 12rem;
  width: auto;
  padding: var(--ext-pad-chip);
  text-align: left;
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-raised);
  color: var(--ext-ink);
}
.ext-decisor__mini:hover {
  border-color: var(--ext-bronze);
}
.ext-decisor__mini--active {
  border-color: var(--ext-glow);
  box-shadow: 0 0 8px color-mix(in srgb, var(--ext-glow) 35%, transparent);
  color: var(--ext-gold);
}
.ext-decisor__art {
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
  flex-shrink: 0;
}
.ext-decisor__icon {
  color: var(--ext-muted);
  flex-shrink: 0;
}
.ext-decisor__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}
.ext-decisor__title {
  color: var(--ext-gold);
  font-size: 0.8125rem;
  line-height: 1.15;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ext-decisor__sub {
  color: var(--ext-muted);
  font-size: 0.72rem;
  line-height: 1.15;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ext-decisor__dot {
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 50%;
  background: var(--ext-verdict-run);
  flex-shrink: 0;
}
.ext-decisor__dot--focus {
  background: var(--ext-glow);
}
.ext-decisor__remove {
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
.ext-decisor__slot:hover .ext-decisor__remove,
.ext-decisor__remove:focus-visible {
  display: grid;
}
.ext-decisor__slot--confirm .ext-decisor__remove {
  display: grid;
  border-color: var(--ext-verdict-skip);
  background: var(--ext-verdict-skip);
  color: var(--ext-bg);
}
.ext-decisor__hud {
  display: flex;
  flex: none;
  flex-direction: column;
  justify-content: center;
  gap: var(--ext-space-1);
  padding: var(--ext-pad-chip);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-decisor__hud-actions {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
}
.ext-decisor--notebook .ext-decisor__group {
  flex-direction: row;
  align-items: center;
  padding: var(--ext-space-1);
}
.ext-decisor--notebook .ext-decisor__mini {
  min-width: 6.5rem;
  max-width: 10.5rem;
}
.ext-decisor--notebook .ext-decisor__art {
  width: 1.25rem;
  height: 1.25rem;
}
.ext-decisor__pop {
  position: absolute;
  bottom: calc(100% + 6px);
  right: 0;
  z-index: 3;
  width: min(36rem, 72vw);
  max-height: var(--pop-room);
  overflow-y: auto;
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  box-shadow: 0 10px 24px rgb(0 0 0 / 0.7);
}
</style>

<style>
.ext-decisor-shade {
  position: absolute;
  inset: 0;
  z-index: 19;
  background: rgb(0 0 0 / 0.65);
}
#overlay-window:has(> .ext-decisor-shade) .ext-decisor {
  z-index: 21;
}
</style>
