<template>
  <nav
    v-if="switcherGroups.length"
    class="ext-side-panel__switcher"
    :aria-label="t('side_panel.layer_tag')"
  >
    <div
      v-for="entry in switcherGroups"
      :key="entry.group"
      class="ext-side-panel__sgroup"
      :title="t(`decider.groups.${entry.group}`)"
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
</template>

<script setup lang="ts">
import { computed, inject, ref } from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import type { WidgetManager } from "../../adapters/ee2/overlay";
import { registry } from "../../adapters/ee2/widget-registry";
import { AppIcon, AppItemSlot } from "../components";
import { useExtI18n } from "../i18n";
import { offerUndo } from "../toast/toast-store";
import { groupForDecider, isSideWidgetType } from "./decider-groups";
import { activeSideId, sideCollapsed, toggleSideWidget } from "./side-store";
import { useWidgetName } from "./use-widget-name";
import { WIDGET_TYPE_ICONS, widgetImage } from "./widget-icons";

/** Seletor agrupado dos widgets de apoio, no topo da coluna lateral. */
const wm = inject<WidgetManager>("wm")!;
const { t } = useExtI18n();
const nameOf = useWidgetName();

const switcherItems = computed(() =>
  wm.widgets.value
    .filter(
      (widget) =>
        !widget.wmFlags.includes("menu::skip") &&
        widget.wmZorder !== "exclusive" &&
        isSideWidgetType(widget.wmType),
    )
    .map((sideWidget) => {
      const spec = registry.widgets.find(
        ({ widget }) => widget.type === sideWidget.wmType,
      )?.widget;
      const shown = sideWidget.wmWants === "show";
      const focused =
        shown && !sideCollapsed.value && activeSideId.value === sideWidget.wmId;
      const name = nameOf(sideWidget.wmType, sideWidget);
      return {
        wmId: sideWidget.wmId,
        wmType: sideWidget.wmType,
        name,
        label: name,
        icon: WIDGET_TYPE_ICONS[sideWidget.wmType],
        image: widgetImage(sideWidget.wmType),
        removable: spec?.instances === "multi",
        shown,
        focused,
      };
    }),
);

const switcherGroups = computed(() =>
  groupForDecider(switcherItems.value, (item) => item.wmType),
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
</script>

<style scoped>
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
</style>
