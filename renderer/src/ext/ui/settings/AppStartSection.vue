<template>
  <ExtSection :title="t('settings.app.title')">
    <div class="ext-settings__switches">
      <ExtSwitch v-model="start.value.value"
        ><span
          >{{ t("settings.app.start_with_windows")
          }}<unsaved-dot :dirty="start.changed.value" /><small>{{
            t("settings.app.start_with_windows_hint")
          }}</small></span
        ></ExtSwitch
      >
      <ExtSwitch v-model="update.value.value"
        ><span
          >{{ t("settings.app.auto_update")
          }}<unsaved-dot :dirty="update.changed.value" /><small>{{
            t("settings.app.auto_update_hint")
          }}</small></span
        ></ExtSwitch
      >
      <ExtSwitch v-model="gameData.value.value"
        >{{ t("game_data.auto") }}<unsaved-dot :dirty="gameData.changed.value"
      /></ExtSwitch>
    </div>
  </ExtSection>
</template>

<script lang="ts">
export default { name: "ExtAppStartSection" };
</script>

<script setup lang="ts">
import type { Config } from "../../adapters/ee2/config";
import { ExtSection, ExtSwitch } from "../components";
import { useExtI18n } from "../i18n";
import { useAddonFlag } from "./use-addon-section";

/** Abrir com o Windows e o que o app baixa sozinho. */
const props = defineProps<{ config: Config }>();
const { t } = useExtI18n();
const start = useAddonFlag(props.config, "startWithWindows");
const update = useAddonFlag(props.config, "autoUpdate");
const gameData = useAddonFlag(props.config, "autoGameData");
</script>
