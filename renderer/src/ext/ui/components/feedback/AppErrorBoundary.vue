<template>
  <div
    v-if="error"
    class="ext-theme ext-boundary"
    :class="{ 'ext-boundary--framed': framed }"
  >
    <ExtNote callout tone="bad" :title="t('error_boundary.title')">
      {{ t("error_boundary.text") }}
    </ExtNote>
    <div class="ext-boundary__actions">
      <ExtButton
        icon="refresh"
        :label="t('error_boundary.retry')"
        @click="retry"
      />
      <ExtButton
        v-if="FEEDBACK_ON"
        variant="ghost"
        :label="t('error_boundary.report')"
        @click="reporting = true"
      />
    </div>
    <FeedbackDialog v-if="reporting" @close="reporting = false" />
  </div>
  <slot v-else :key="attempt" />
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useErrorBoundary } from "../../composables/use-error-boundary";
import { FEEDBACK_ON } from "../../feedback/feedback-open";
import FeedbackDialog from "../../feedback/FeedbackDialog.vue";
import { useExtI18n } from "../../i18n";
import ExtButton from "../ExtButton.vue";
import ExtNote from "../ExtNote.vue";

/** Um erro ao desenhar uma janela fica nela: as outras e o painel continuam. */
const props = defineProps<{
  /** A janela ou zona, para o registro dizer de onde veio. */
  where: string;
  /** Fora do painel não há fundo atrás: o aviso traz o dele. */
  framed?: boolean;
}>();

const { t } = useExtI18n();
const { error, attempt, retry } = useErrorBoundary(() => props.where);
const reporting = ref(false);
</script>

<style scoped>
.ext-boundary {
  display: grid;
  gap: var(--ext-space-3);
  max-width: 32rem;
  padding: var(--ext-window-pad);
}
.ext-boundary--framed {
  background: var(--ext-panel);
}
.ext-boundary__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
</style>
