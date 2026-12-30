<template>
  <AppCallout
    v-if="current"
    :tone="error ? 'bad' : 'warn'"
    class="ext-ai-notice"
  >
    <AppIcon name="warning" />
    <span class="ext-ai-notice__body">
      <span>{{ aiErrorMessage(current, t) }}</span>
      <a
        v-if="target && settings"
        :href="'#ext-ai-' + target"
        class="ext-link"
        @click.prevent="openSetting"
      >
        {{ t("loot_filter.open_ai_setting", [t("settings.ai." + target)]) }}
      </a>
    </span>
  </AppCallout>
</template>

<script setup lang="ts">
import { computed, inject } from "vue";
import type { WidgetManager } from "../../adapters/ee2/overlay";
import type { AiClientError } from "../../adapters/host/ai-client";
import { AppIcon, AppCallout } from "../components";
import { useExtI18n } from "../i18n";
import { aiErrorMessage } from "./ai-feedback";
import { AI_SETTINGS_FLAG, aiSettingForError } from "./ai-settings-target";

const props = defineProps<{
  error?: AiClientError | null;
  unavailable?: "disabled" | "not-configured";
}>();
const { t } = useExtI18n();
const wm = inject<WidgetManager | null>("wm", null);
const settings = computed(() =>
  wm?.widgets.value.find((widget) => widget.wmType === "settings"),
);
const current = computed<AiClientError | null>(() =>
  props.unavailable ? { kind: props.unavailable } : (props.error ?? null),
);
const target = computed(() =>
  current.value ? aiSettingForError(current.value.kind) : undefined,
);

function openSetting() {
  const widget = settings.value;

  if (!wm || !widget || !target.value) {
    return;
  }

  wm.setFlag(widget.wmId, AI_SETTINGS_FLAG + target.value, true);

  if (widget.wmWants !== "show") {
    wm.show(widget.wmId);
  }

  wm.bringToTop(widget.wmId);
}
</script>

<style scoped>
.ext-ai-notice {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: baseline;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-row);
  border: 1px solid color-mix(in srgb, currentColor 50%, transparent);
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, currentColor 8%, var(--ext-well));
  line-height: 1.4;
}
.ext-ai-notice__body {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--ext-space-1) var(--ext-space-3);
}
.ext-ai-notice .ext-link:focus-visible {
  outline: 1px solid var(--ext-gold);
  outline-offset: 2px;
}
</style>
