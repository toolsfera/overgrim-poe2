<template>
  <div class="ext-theme ext-settings">
    <AppSection :title="t('ext.settings.page.tips')">
      <AppField :label="t(':show_tips_frequency')"
        ><AppSelect
          v-model="tipsFrequency"
          :options="
            [1, 2, 3, 4, 5, 6].map((n) => ({
              value: n,
              label: t(`:tip_frequency_${n}`),
            }))
          "
      /></AppField>
    </AppSection>
    <AppSection :title="t(':tips_header')">
      <div class="ext-settings__tip">
        <AppButton
          icon-only
          icon="arrow-right"
          class="ext-settings__back"
          :label="t('ext.settings.page.previous')"
          @click="showPrev"
        />
        <tip :selected="currentTip" />
        <AppButton
          icon-only
          icon="arrow-right"
          :label="t('ext.settings.page.next')"
          @click="showNext"
        />
      </div>
    </AppSection>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from "vue";
import { useI18nNs } from "@/web/i18n";
import {
  AppButton,
  AppField,
  AppSection,
  AppSelect,
} from "@/ext/ui/components"; // [ext]
import { configModelValue, configProp } from "./utils";
import Tip from "../help/Tip.vue";
import { TIP_COUNT } from "../help/tips";

export default defineComponent({
  name: "settings.help",
  components: { AppButton, AppField, AppSection, AppSelect, Tip },
  props: configProp(),
  setup(props) {
    const { t } = useI18nNs("settings");
    const currentTip = ref(1);
    const showNext = () => {
      currentTip.value += 1;
      if (currentTip.value > TIP_COUNT) {
        currentTip.value = 1;
      }
    };
    const showPrev = () => {
      currentTip.value -= 1;
      if (currentTip.value < 1) {
        currentTip.value = TIP_COUNT;
      }
    };

    return {
      t,
      tipsFrequency: configModelValue(() => props.config, "tipsFrequency"),
      currentTip,
      showNext,
      showPrev,
    };
  },
});
</script>
