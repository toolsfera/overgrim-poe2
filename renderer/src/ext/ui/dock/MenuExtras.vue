<template>
  <AppInsetGroup
    class="ext-extras"
    :class="{ 'ext-extras--vertical': vertical }"
    :title="showLabel ? t('widget_menu.shortcuts') : ''"
  >
    <div class="ext-extras__slots">
      <AppItemSlot
        button
        icon="windows"
        data-tour="organize"
        :label="t('widget_menu.organize')"
        @click="organizeWindows"
      />
      <AppItemSlot
        button
        icon="question"
        data-tour="help"
        :label="t('tour.open')"
        @click="startTour"
      />
      <AppItemSlot
        v-if="FEEDBACK_ON"
        button
        icon="chat"
        data-tour="feedback"
        :active="talking"
        :label="t('feedback.open')"
        @click="talking = true"
      />
      <AppItemSlot
        v-if="COFFEE_URL || PIX_CODE"
        button
        icon="mug"
        :active="supporting"
        :label="t('support.hint')"
        @click="supporting = true"
      />
    </div>
    <FeedbackDialog v-if="talking" @close="talking = false" />
    <SupportDialog v-if="supporting" @close="supporting = false" />
  </AppInsetGroup>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { AppItemSlot, AppInsetGroup } from "../components";
import { useLeaveOverlay } from "../composables/use-leave-overlay";
import FeedbackDialog from "../feedback/FeedbackDialog.vue";
import { FEEDBACK_ON } from "../feedback/feedback-open";
import { useExtI18n } from "../i18n";
import { organizeWindows } from "../layout/window-magnet";
import { COFFEE_URL, PIX_CODE } from "../support/support-link";
import SupportDialog from "../support/SupportDialog.vue";
import { startTour } from "../tour/tour-store";

/** No fim do menu, do tamanho dos outros grupos: arrumar as janelas, o tour, falar com a gente e o apoio. */
withDefaults(
  defineProps<{
    /** O menu tem mais de uma linha: os atalhos viram uma coluna da altura dele. */
    vertical: boolean;
    showLabel?: boolean;
  }>(),
  { showLabel: true },
);
const { t } = useExtI18n();

const supporting = ref(false);
const talking = ref(false);
useLeaveOverlay(() => {
  supporting.value = false;
  talking.value = false;
});
</script>

<style scoped>
.ext-extras {
  flex: none;
}
.ext-extras__slots {
  display: flex;
  flex: 1;
  gap: var(--ext-space-1);
}
.ext-extras--vertical .ext-extras__slots {
  flex-direction: column;
  align-items: center;
}
/* Dividem a altura das linhas do menu. */
.ext-extras--vertical .ext-slot {
  flex: 1 1 0;
  height: auto;
  min-height: 2rem;
}
</style>
