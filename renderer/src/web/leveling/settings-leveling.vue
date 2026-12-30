<template>
  <div class="ext-theme ext-settings">
    <!-- [ext] a escolha primeiro; a conta, só para quem quiser saber -->
    <AppSection :title="t('ext.xp.strip')">
      <AppField
        :label="t('ext.xp.format')"
        :hint="t('ext.xp.format_hint')"
        :dirty="isFieldDirty(xpWidget, 'thin')"
      >
        <AppSelect v-model="xpThin" :options="xpFormats" />
      </AppField>
      <div class="ext-settings__switches">
        <AppSwitch v-model="showExp"
          >{{ t(":show_exp") }}<unsaved-dot :obj="xpWidget" k="showExp"
        /></AppSwitch>
      </div>
    </AppSection>
    <AppSection :title="t('ext.xp.how')">
      <p>{{ t("ext.xp.how_loss") }}</p>
      <p>{{ t("ext.xp.how_target") }}</p>
      <p class="ext-settings__hint">
        {{ t("ext.xp.how_limit") }} {{ t(":exp_inspire") }}
        <a
          class="ext-link"
          href="https://github.com/JusKillmeQik/PoE-Leveling-Guide?tab=readme-ov-file#experience-tracker"
          target="_blank"
          >PoE-Leveling-Guide</a
        >
      </p>
    </AppSection>
  </div>
</template>
<script lang="ts">
import { defineComponent, computed } from "vue";
import { useI18nNs } from "@/web/i18n";
import {
  AppField,
  AppSection,
  AppSelect,
  AppSwitch,
} from "@/ext/ui/components"; // [ext]
import { setXpFormat } from "@/ext/ui/leveling/xp-format"; // [ext]
import { isFieldDirty } from "@/ext/ui/settings/unsaved/unsaved-store"; // [ext]
import { configModelValue, configProp, findWidget } from "../settings/utils.js";
import { XpWidget } from "./widget.js";

export default defineComponent({
  name: "ext.xp.settings_name", // [ext]
  components: { AppField, AppSection, AppSelect, AppSwitch },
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
