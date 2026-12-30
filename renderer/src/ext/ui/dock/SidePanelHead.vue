<template>
  <header class="ext-side-panel__head">
    <img v-if="image" :src="image" class="ext-side-panel__art" alt="" />
    <AppIcon
      v-else
      :name="WIDGET_TYPE_ICONS[widget.wmType] ?? 'windows'"
      class="ext-side-panel__icon"
    />
    <div class="ext-side-panel__title-wrap">
      <h3>{{ nameOf(widget.wmType, widget) }}</h3>
      <span class="ext-side-panel__tag">{{ t("side_panel.layer_tag") }}</span>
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
        v-if="editMode"
        small
        icon-only
        icon="edit"
        :label="t('side_panel.edit')"
        :variant="editingInline ? 'primary' : 'ghost'"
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
</template>

<script setup lang="ts">
import { computed, inject } from "vue";
import type { Widget, WidgetManager } from "../../adapters/ee2/overlay";
import { AppButton, AppIcon } from "../components";
import { useExtI18n } from "../i18n";
import { UNDOCKED_FLAG } from "./dock-store";
import {
  setSidePinned,
  sideCollapsed,
  sideEditingId,
  sideMeta,
  sidePinned,
} from "./side-store";
import { useWidgetName } from "./use-widget-name";
import { WIDGET_TYPE_ICONS, widgetImage } from "./widget-icons";

/** O nome do widget aberto na coluna lateral e o que dá para fazer com ele. */
const props = defineProps<{ widget: Widget }>();

const wm = inject<WidgetManager>("wm")!;
const { t } = useExtI18n();
const nameOf = useWidgetName();
const image = computed(() => widgetImage(props.widget.wmType));
const editMode = computed(() => sideMeta.value[props.widget.wmId]?.editMode);
const editingInline = computed(() => sideEditingId.value === props.widget.wmId);

function toggleEdit() {
  const { wmId } = props.widget;

  if (editMode.value === "inline") {
    sideEditingId.value = editingInline.value ? null : wmId;
    return;
  }

  const settings = wm.widgets.value.find((item) => item.wmType === "settings");

  if (editMode.value === "settings" && settings) {
    wm.setFlag(settings.wmId, `settings::widget=${wmId}`, true);
    wm.show(settings.wmId);
  }
}

function undock() {
  if (editingInline.value) {
    sideEditingId.value = null;
  }

  wm.setFlag(props.widget.wmId, UNDOCKED_FLAG, true);
}
</script>

<style scoped>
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
  padding: 0 var(--ext-space-1);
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
</style>
