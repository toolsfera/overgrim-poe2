<template>
  <div class="ext-theme ext-settings ext-settings--fill">
    <ExtSection :title="t('ext.settings.page.record')">
      <div class="ext-settings__switches">
        <ExtSwitch v-model="logKeys"
          >{{ t("settings.debug_hotkeys")
          }}<unsaved-dot :obj="config" k="logKeys"
        /></ExtSwitch>
      </div>
      <pre class="ext-settings__log">{{ logs }}</pre>
    </ExtSection>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import { useI18n } from "vue-i18n";
import { ExtSection, ExtSwitch } from "@/ext/ui/components"; // [ext]
import { configProp, configModelValue } from "./utils";
import { Host } from "@/web/background/IPC";

export default defineComponent({
  name: "settings.debug",
  components: { ExtSection, ExtSwitch },
  props: configProp(),
  setup(props) {
    const { t } = useI18n();

    return {
      t,
      logs: Host.logs,
      logKeys: configModelValue(() => props.config, "logKeys"),
    };
  },
});
</script>
