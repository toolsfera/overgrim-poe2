<template>
  <span class="ext-hotkey-link">
    <span>{{ t("hotkeys.current") }}</span>
    <kbd v-if="hotkey">{{ hotkey }}</kbd>
    <AppButton
      small
      :label="t(hotkey ? 'hotkeys.change' : 'hotkeys.set')"
      :hint="t('hotkeys.where')"
      @click="openHotkeySettings"
    />
  </span>
</template>

<script setup lang="ts">
import { inject } from "vue";
import type { WidgetManager } from "../../../adapters/ee2/overlay";
import { useExtI18n } from "../../i18n";
import AppButton from "./AppButton.vue";

/** Tecla atual de um widget. A troca é sempre em Configurações → Teclas de atalho. */
const props = defineProps<{ hotkey: string | null; widgetType: string }>();
const { t } = useExtI18n();
const wm = inject<WidgetManager | null>("wm", null);

function openHotkeySettings() {
  const find = (type: string) =>
    wm?.widgets.value.find((widget) => widget.wmType === type);
  const settings = find("settings");
  const owner = find(props.widgetType);

  if (!wm || !settings) {
    return;
  }

  // Com o id de um widget sem página própria, a janela abre em "Teclas de atalho".
  if (owner) {
    wm.setFlag(settings.wmId, `settings::widget=${owner.wmId}`, true);
  }

  wm.show(settings.wmId);
  wm.bringToTop(settings.wmId);
}
</script>

<style scoped>
.ext-hotkey-link {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
kbd {
  padding: 0 var(--ext-space-1);
  border: 1px solid var(--ext-field-line);
  border-radius: var(--ext-radius);
  background: var(--ext-field);
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
}
</style>
