<template>
  <div class="ext-theme ext-settings">
    <ExtSection :title="t('ext.settings.page.tips')">
      <ExtField :label="t(':show_tips_frequency')"
        ><ExtSelect
          v-model="tipsFrequency"
          :options="
            [1, 2, 3, 4, 5, 6].map((n) => ({
              value: n,
              label: t(`:tip_frequency_${n}`),
            }))
          "
      /></ExtField>
    </ExtSection>
    <ExtSection :title="t(':tips_header')">
      <div class="ext-settings__tip">
        <ExtButton
          icon-only
          icon="arrow-right"
          class="ext-settings__back"
          :label="t('ext.settings.page.previous')"
          @click="showPrev"
        />
        <tip :selected="currentTip" />
        <ExtButton
          icon-only
          icon="arrow-right"
          :label="t('ext.settings.page.next')"
          @click="showNext"
        />
      </div>
    </ExtSection>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from "vue";
import { useI18nNs } from "@/web/i18n";
import {
  ExtButton,
  ExtField,
  ExtSection,
  ExtSelect,
} from "@/ext/ui/components"; // [ext]
import { configModelValue, configProp } from "./utils";
import Tip from "../help/Tip.vue";
import { TIP_COUNT } from "../help/tips";

export default defineComponent({
  name: "settings.help",
  components: { ExtButton, ExtField, ExtSection, ExtSelect, Tip },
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
