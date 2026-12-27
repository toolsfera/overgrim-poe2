<template>
  <div class="ext-theme ext-settings">
    <ExtSection
      :title="t('ext.settings.page.log')"
      :intro="t(':enable_read_client_logs')"
    >
      <ExtField
        :label="t('settings.poe_log_file')"
        :dirty="isFieldDirty(config, 'clientLog')"
      >
        <ExtInput
          v-model.trim="clientLog"
          placeholder="...?/Grinding Gear Games/Path of Exile 2/logs/Client.txt"
        />
      </ExtField>
      <div class="ext-settings__switches">
        <ExtSwitch v-model="readClientLog"
          >{{ t("settings.read_client_log")
          }}<unsaved-dot :obj="config" k="readClientLog"
        /></ExtSwitch>
      </div>
      <p class="ext-settings__hint">{{ t("settings.client_log_explain") }}</p>
    </ExtSection>
    <ExtSection
      :title="t(':exp_tracking')"
      :intro="t(':exp_tracking_help_tldr')"
    >
      <div class="ext-settings__switches">
        <ExtSwitch v-model="showExp"
          >{{ t(":show_exp") }}<unsaved-dot :obj="xpWidget" k="showExp"
        /></ExtSwitch>
      </div>
      <p class="ext-settings__hint">{{ t(":exp_astrict") }}</p>
      <p class="ext-settings__hint">{{ t(":exp_tracking_help") }}</p>
      <p class="ext-settings__hint">
        {{ t(":exp_inspire") }}
        <a
          class="ext-link"
          href="https://github.com/JusKillmeQik/PoE-Leveling-Guide?tab=readme-ov-file#experience-tracker"
          target="_blank"
          >PoE-Leveling-Guide</a
        >
      </p>
    </ExtSection>
  </div>
</template>
<script lang="ts">
import { defineComponent, computed } from "vue";
import { useI18nNs } from "@/web/i18n";
import { ExtField, ExtInput, ExtSection, ExtSwitch } from "@/ext/ui/components"; // [ext]
import { isFieldDirty } from "@/ext/ui/settings/unsaved/unsaved-store"; // [ext]
import { configModelValue, configProp, findWidget } from "../settings/utils.js";
import { XpWidget } from "./widget.js";
import { Host } from "@/web/background/IPC.js";

export default defineComponent({
  name: "leveling.name",
  components: { ExtField, ExtInput, ExtSection, ExtSwitch },
  props: configProp(),
  setup(props) {
    const configXpWidget = computed(() =>
      findWidget<XpWidget>("experience-tracker", props.config)!,
    );

    const { t } = useI18nNs("leveling");

    return {
      t,
      isFieldDirty, // [ext]
      readClientLog: configModelValue(() => props.config, "readClientLog"),
      clientLog: configModelValue(() => props.config, "clientLog"),
      showExp: configModelValue(() => configXpWidget.value, "showExp"),
      xpWidget: configXpWidget, // [ext] pontinho de "não salvo"
      triggerReparseLog: () => {
        Host.sendEvent({
          name: "CLIENT->MAIN::re-parse-log",
          payload: undefined,
        });
      },
    };
  },
});
</script>
