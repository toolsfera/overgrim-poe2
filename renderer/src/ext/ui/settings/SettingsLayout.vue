<template>
  <div class="ext-theme ext-settings">
    <AppSection
      :title="t('settings.layout.title')"
      :intro="t('settings.layout.intro')"
    >
      <AppSwitch v-model="layout.dock"
        >{{ t("settings.layout.dock") }}<unsaved-dot :dirty="changed('dock')"
      /></AppSwitch>
      <AppField :label="t('settings.layout.side')" :dirty="changed('dockSide')">
        <AppSelect v-model="layout.dockSide" :disabled="!layout.dock">
          <option value="right">{{ t("settings.layout.side_right") }}</option>
          <option value="left">{{ t("settings.layout.side_left") }}</option>
        </AppSelect>
      </AppField>
      <AppSwitch v-model="layout.dockFill" :disabled="!layout.dock"
        ><span
          >{{ t("settings.layout.fill")
          }}<unsaved-dot :dirty="changed('dockFill')" /><small>{{
            t("settings.layout.fill_hint")
          }}</small></span
        ></AppSwitch
      >
      <AppField
        v-if="!layout.dockFill"
        :label="t('settings.layout.width')"
        :hint="t('settings.layout.width_hint')"
        :dirty="changed('dockWidth')"
      >
        <AppInput
          :model-value="layout.dockWidth"
          @change="setDockWidth($event)"
          class="ext-settings__number"
          type="number"
          :min="DOCK_WIDTH_LIMITS.min"
          :max="DOCK_WIDTH_LIMITS.max"
          :disabled="!layout.dock"
        />
      </AppField>
    </AppSection>

    <AppSection :title="t('settings.layout.game')">
      <AppSwitch v-model="layout.pauseGame"
        ><span
          >{{ t("settings.layout.pause_game")
          }}<unsaved-dot :dirty="changed('pauseGame')" /><small>{{
            t("settings.layout.pause_game_hint")
          }}</small></span
        ></AppSwitch
      >
    </AppSection>
  </div>
</template>

<script lang="ts">
export default { name: "ext.settings.layout.name" };
</script>

<script setup lang="ts">
import type { Config } from "../../adapters/ee2/config";
import {
  DOCK_WIDTH_LIMITS,
  readAddonSettings,
} from "../../core/settings/addon-settings";
import {
  AppField,
  AppInput,
  AppSection,
  AppSelect,
  AppSwitch,
} from "../components";
import { useExtI18n } from "../i18n";
import { useAddonSection } from "./use-addon-section";

/** Onde as janelas abrem e o que acontece com o jogo quando elas aparecem. */
const props = defineProps<{ config: Config }>();
const { t } = useExtI18n();
const { value: layout, changed } = useAddonSection(props.config, "layout");

/** Guarda a largura já dentro dos limites e mostra no campo o valor que ficou. */
function setDockWidth(event: Event) {
  const input = event.target as HTMLInputElement;
  layout.dockWidth = readAddonSettings({
    layout: { dockWidth: Number(input.value) },
  }).layout.dockWidth;
  input.value = String(layout.dockWidth);
}
</script>
