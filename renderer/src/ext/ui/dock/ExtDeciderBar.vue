<template>
  <footer
    v-show="visible"
    ref="root"
    class="ext-theme ext-decider"
    :class="`ext-decider--${layoutSpec.tier}`"
    :data-top="atTop || undefined"
    :style="barStyle"
  >
    <AppWindowFrame class="ext-decider__frame">
      <div class="ext-decider__bar">
        <section class="ext-decider__section">
          <span
            v-if="layoutSpec.showDeciderHeaders"
            class="ext-decider__label"
            >{{ t("decider.view_label") }}</span
          >
          <div class="ext-decider__views" role="group">
            <button
              type="button"
              class="ext-chip ext-decider__view"
              :class="{ 'ext-decider__view--active': !onlyFixed }"
              :aria-pressed="!onlyFixed"
              @click="onlyFixed = false"
            >
              <AppIcon name="columns" />
              <span>{{ t("decider.view_panel") }}</span>
            </button>
            <button
              type="button"
              class="ext-chip ext-decider__view"
              :class="{ 'ext-decider__view--active': onlyFixed }"
              :aria-pressed="onlyFixed"
              @click="onlyFixed = true"
            >
              <AppIcon name="eye" />
              <span>{{ t("decider.view_ingame") }}</span>
            </button>
          </div>
        </section>

        <section class="ext-decider__section ext-decider__section--sep">
          <span
            v-if="layoutSpec.showDeciderHeaders"
            class="ext-decider__label"
            >{{ t("decider.hud_shortcuts") }}</span
          >
          <div class="ext-decider__actions">
            <AppItemSlot
              v-for="pin in pinWidgets"
              :key="pin.wmId"
              button
              :image="pin.image"
              :icon="pin.icon"
              :active="pin.on"
              :label="pin.name"
              @click="togglePin(pin)"
            />
            <AppItemSlot
              button
              icon="pushpin"
              :active="pinning"
              :label="t(pinning ? 'pins.close' : 'pins.open')"
              @click="pinning = !pinning"
            />
            <AppItemSlot
              button
              icon="windows"
              :label="t('widget_menu.organize')"
              @click="organizeWindows"
            />
            <AppItemSlot
              button
              :image="skinIconUrl(activeSkinId, 'hud-move')"
              :active="movingHud"
              :label="t(movingHud ? 'hud.move_done' : 'hud.move')"
              @click="movingHud = !movingHud"
            />
            <AppItemSlot
              v-if="canReopenSide"
              button
              icon="columns"
              :label="t('side_panel.reopen')"
              @click="reopenSide"
            />
          </div>
        </section>

        <section
          v-if="movingHud"
          class="ext-decider__section ext-decider__section--sep ext-decider__move"
          role="status"
        >
          <span class="ext-decider__move-hint">
            <span>{{ t("hud.move_drag_hint") }}</span>
            <span class="ext-decider__hint-sep" aria-hidden="true" />
            <span class="ext-decider__kbd">
              <kbd>Esc</kbd>
              {{ t("hud.move_esc_suffix") }}
            </span>
          </span>
          <AppButton
            small
            icon="undo"
            :label="t('hud.move_undo')"
            @click="undo"
          />
          <AppButton
            small
            variant="primary"
            icon="check"
            :label="t('hud.move_done')"
            @click="movingHud = false"
          />
        </section>
      </div>
    </AppWindowFrame>

    <div
      v-if="pinning"
      class="ext-decider__pop"
      :style="{ '--pop-room': `${popRoom}px` }"
    >
      <PinnedPicker :name-of="nameOf" />
    </div>
    <Teleport v-if="pinning" to="#overlay-window">
      <div class="ext-decider-shade" @click="pinning = false" />
    </Teleport>
    <Teleport v-if="visible && (onlyFixed || movingHud)" to="#overlay-window">
      <div class="ext-decider-grid" aria-hidden="true" />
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
import { AppConfig } from "../../adapters/ee2/config";
import type { Widget, WidgetManager } from "../../adapters/ee2/overlay";
import { registry } from "../../adapters/ee2/widget-registry";
import {
  edgePadding,
  getAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { overlayLayoutFor } from "../../core/layout/overlay-layout";
import { skinIconUrl } from "../../core/skins/skins";
import { AppButton, AppWindowFrame, AppIcon, AppItemSlot } from "../components";
import { useDialog } from "../composables/use-dialog";
import { useLeaveOverlay } from "../composables/use-leave-overlay";
import { movingHud, onlyFixed } from "../hud/hud-mode";
import { usePlacesUndo } from "../hud/places-undo";
import { isPinKind, isPinned, pinWidget } from "../hud/pinned-widgets";
import PinnedPicker from "../hud/PinnedPicker.vue";
import { useExtI18n } from "../i18n";
import { organizeWindows } from "../layout/window-magnet";
import { xpEditing } from "../leveling/xp-edit-store";
import { activeSkinId } from "../theme/use-skin";
import { isSideWidgetType } from "./decider-groups";
import { overlayOpenedByHotkey } from "./dock-store";
import {
  activeSideId,
  deciderHeight,
  focusSideWidget,
  sideCollapsed,
} from "./side-store";
import { isDefaultTitle, WIDGET_TYPE_ICONS, widgetImage } from "./widget-icons";

/** Rodapé compacto: troca clara entre as visões do overlay + atalhos dos widgets fixos em jogo. */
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

const availableSideWidgets = computed(() =>
  wm.widgets.value.filter(
    (w) =>
      !w.wmFlags.includes("menu::skip") &&
      w.wmZorder !== "exclusive" &&
      isSideWidgetType(w.wmType),
  ),
);
const canReopenSide = computed(
  () =>
    availableSideWidgets.value.length > 0 &&
    (sideCollapsed.value ||
      !availableSideWidgets.value.some((w) => w.wmWants === "show")),
);
function reopenSide() {
  const target =
    availableSideWidgets.value.find((w) => w.wmId === activeSideId.value) ??
    availableSideWidgets.value[0];
  if (target) focusSideWidget(wm, target.wmId);
}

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

const pinning = ref(false);
const popRoom = computed(() =>
  Math.max(220, screen.value.height - deciderHeight.value - 48),
);
useLeaveOverlay(() => {
  pinning.value = false;
  movingHud.value = false;
  onlyFixed.value = false;
});
useDialog(
  () => pinning.value,
  () => (pinning.value = false),
);
useDialog(
  () => movingHud.value,
  () => (movingHud.value = false),
);

const root = ref<HTMLElement | null>(null);
const { undo } = usePlacesUndo();
const atTop = computed(() => onlyFixed.value);
const barStyle = computed(() => {
  const edge = edgePadding();
  return {
    ...(atTop.value ? { top: `${edge}px` } : { bottom: `${edge}px` }),
    maxWidth: `calc(100vw - ${2 * edge}px)`,
  };
});

let publishRaf = 0;
function publishHeightNow() {
  const next =
    !visible.value || atTop.value || !root.value
      ? 0
      : Math.ceil(root.value.getBoundingClientRect().height);
  if (deciderHeight.value !== next) deciderHeight.value = next;
}
function publishHeight() {
  if (publishRaf) cancelAnimationFrame(publishRaf);
  publishRaf = requestAnimationFrame(() => {
    publishRaf = 0;
    publishHeightNow();
  });
}

const observer = new ResizeObserver(publishHeight);
onMounted(() => {
  window.addEventListener("resize", readScreen);
  if (root.value) observer.observe(root.value);
  nextTick(publishHeight).catch(() => undefined);
});
onBeforeUnmount(() => {
  if (publishRaf) cancelAnimationFrame(publishRaf);
  deciderHeight.value = 0;
  window.removeEventListener("resize", readScreen);
  observer.disconnect();
});
watch(
  () => [
    visible.value,
    atTop.value,
    movingHud.value,
    layoutSpec.value.tier,
    pinWidgets.value.length,
    canReopenSide.value,
    edgePadding(),
  ],
  () => nextTick(publishHeight).catch(() => undefined),
);
</script>

<style scoped>
.ext-decider {
  position: absolute;
  left: 50%;
  z-index: 901;
  display: flex;
  width: fit-content;
  transform: translateX(-50%);
}
.ext-decider__frame {
  display: flex;
  width: fit-content;
  max-width: 100%;
}
.ext-decider__bar {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  width: auto;
  max-width: 100%;
  padding: var(--ext-space-3) var(--ext-frame-pad);
  background: var(--ext-panel-surface);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
.ext-decider__section {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  flex-shrink: 0;
}
.ext-decider__section--sep {
  padding-left: var(--ext-space-3);
  border-left: 1px solid var(--ext-line);
}
.ext-decider__label {
  color: var(--ext-muted);
  font-size: 0.7rem;
  font-family: var(--ext-font-display);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  white-space: nowrap;
}
.ext-decider__views {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
}
.ext-decider__view {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  height: var(--ext-control);
  min-height: var(--ext-control);
  padding: 0 var(--ext-control-pad);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-raised);
  color: var(--ext-muted);
  font-size: var(--ext-control-sm-text);
  white-space: nowrap;
}
.ext-decider__section :deep(.ext-button) {
  height: var(--ext-control);
  min-height: var(--ext-control);
}
.ext-decider__view:hover {
  border-color: var(--ext-edge-on);
  color: var(--ext-ink);
}
.ext-decider__view--active {
  border-color: var(--ext-edge-on);
  background: color-mix(in srgb, var(--ext-glow) 16%, var(--ext-panel-raised));
  color: var(--ext-gold);
}
.ext-decider__move-hint {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  color: var(--ext-muted);
  font-size: var(--ext-control-sm-text);
  white-space: nowrap;
}
.ext-decider__hint-sep {
  width: 1px;
  height: 0.85rem;
  background: var(--ext-line);
}
.ext-decider__kbd {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
}
.ext-decider__move-hint kbd {
  padding: 0 0.35rem;
  border: 1px solid var(--ext-field-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  color: var(--ext-gold);
  font: 600 0.72rem / 1.45 var(--ext-font-body);
}
.ext-decider__actions {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
}
.ext-decider__pop {
  position: absolute;
  bottom: calc(100% + 6px);
  right: 0;
  z-index: 3;
  width: min(36rem, 72vw);
  max-height: var(--pop-room);
  overflow-y: auto;
  border: 1px solid var(--ext-edge);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  box-shadow: 0 10px 24px rgb(0 0 0 / calc(0.7 * var(--ext-shade)));
}
.ext-decider[data-top] .ext-decider__pop {
  top: calc(100% + 6px);
  bottom: auto;
}
</style>

<style>
.ext-decider-shade {
  position: absolute;
  inset: 0;
  z-index: 900;
  background: rgb(0 0 0 / 0.65);
}
.ext-decider-grid {
  position: absolute;
  inset: 0;
  z-index: -2;
  background-image:
    linear-gradient(var(--ext-gold) 0 0), linear-gradient(var(--ext-gold) 0 0),
    linear-gradient(to right, var(--ext-gold) 1px, transparent 1px),
    linear-gradient(var(--ext-gold) 1px, transparent 1px);
  background-position: center;
  background-repeat: no-repeat, no-repeat, repeat, repeat;
  background-size:
    2px 100%,
    100% 2px,
    64px 64px,
    64px 64px;
  opacity: 0.16;
  pointer-events: none;
}
#overlay-window:has(> .ext-decider-shade) .ext-decider {
  z-index: 902;
}
</style>
