<template>
  <div class="ext-theme ext-settings">
    <ExtSection
      :title="t(':exp_tracking')"
      :intro="t(':exp_tracking_help_tldr')"
    >
      <!-- [ext] A mesma escolha que aparece no widget, aqui junto às demais preferências. -->
      <ExtField
        :label="t('ext.xp.format')"
        :hint="t('ext.xp.format_hint')"
        :dirty="isFieldDirty(xpWidget, 'thin')"
      >
        <ExtSelect v-model="xpThin" :options="xpFormats" />
      </ExtField>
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
import {
  ExtField,
  ExtSection,
  ExtSelect,
  ExtSwitch,
} from "@/ext/ui/components"; // [ext]
import { setXpFormat } from "@/ext/ui/leveling/xp-format"; // [ext]
import { isFieldDirty } from "@/ext/ui/settings/unsaved/unsaved-store"; // [ext]
import { configModelValue, configProp, findWidget } from "../settings/utils.js";
import { XpWidget } from "./widget.js";

export default defineComponent({
  name: "ext.xp.settings_name", // [ext]
  components: { ExtField, ExtSection, ExtSelect, ExtSwitch },
  props: configProp(),
  setup(props) {
    const configXpWidget = computed(() =>
      findWidget<XpWidget>("experience-tracker", props.config)!,
    );

    const { t } = useI18nNs("leveling");
    const xpThin = computed({
      get: () => Boolean(configXpWidget.value.thin),
      set: (thin: boolean) => setXpFormat(configXpWidget.value, thin),
    }); // [ext]
    const xpFormats = computed(() => [
      { value: false, label: t("ext.xp.format_full") },
      { value: true, label: t("ext.xp.format_thin") },
    ]); // [ext]

    return {
      xpThin,
      xpFormats,
      t,
      isFieldDirty, // [ext]
      showExp: configModelValue(() => configXpWidget.value, "showExp"),
      xpWidget: configXpWidget, // [ext] pontinho de "não salvo"
    };
  },
});
</script>
