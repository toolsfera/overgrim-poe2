<template>
  <div class="ext-theme ext-settings ext-settings--fill">
    <AppSection :title="t('ext.settings.page.record')">
      <div class="ext-settings__switches">
        <AppSwitch v-model="logKeys"
          >{{ t("settings.debug_hotkeys")
          }}<unsaved-dot :obj="config" k="logKeys"
        /></AppSwitch>
      </div>
      <pre class="ext-settings__log">{{ logs }}</pre>
    </AppSection>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import { useI18n } from "vue-i18n";
import { AppSection, AppSwitch } from "@/ext/ui/components"; // [ext]
import { configProp, configModelValue } from "./utils";
import { Host } from "@/web/background/IPC";

export default defineComponent({
  name: "settings.debug",
  components: { AppSection, AppSwitch },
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
