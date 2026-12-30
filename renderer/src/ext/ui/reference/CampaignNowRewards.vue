<template>
  <AppTopicBand
    :title="t('reference.campaign.now.rewards', [taken, total])"
    :note="t('reference.campaign.now.foot')"
    :progress="progress"
  >
    <p v-if="!pending.length" class="ext-campnow__good">
      <AppIcon name="check" />
      {{ t("reference.campaign.now.all_taken") }}
    </p>
    <ul v-else class="ext-campnow__rewards">
      <AppChecklistStep v-for="row in pending" :key="row.key" :title="row.text">
        <AppBadge
          v-if="row.here"
          tone="gold"
          :label="t('reference.campaign.now.here')"
        />
        <AppBadge
          v-else-if="row.behind"
          tone="warn"
          :label="t('reference.campaign.now.behind')"
        />
        <p>
          {{ row.quest }}, {{ row.area
          }}<small v-if="!row.translated">
            {{ t("crafting.mods.untranslated") }}</small
          >
        </p>
        <template #end>
          <AppCompletionCheck
            :label="t('reference.campaign.now.mark', [row.quest])"
            @click="emit('mark', row.index)"
          />
        </template>
      </AppChecklistStep>
    </ul>
    <p v-if="lastAuto" class="ext-campnow__muted">
      {{ t("reference.campaign.now.auto", [lastAuto]) }}
    </p>
  </AppTopicBand>
</template>

<script setup lang="ts">
import {
  AppBadge,
  AppChecklistStep,
  AppCompletionCheck,
  AppIcon,
  AppTopicBand,
} from "../components";
import { useExtI18n } from "../i18n";
import type { CampaignPendingReward } from "./use-campaign-now";

/** As recompensas permanentes do ato que ainda faltam, para marcar na própria linha. */
defineProps<{
  taken: number;
  total: number;
  /** De 0 a 1. */
  progress: number;
  pending: CampaignPendingReward[];
  /** A última que o log marcou sozinho; vazio quando nenhuma. */
  lastAuto: string;
}>();
const emit = defineEmits<{ mark: [index: number] }>();

const { t } = useExtI18n();
</script>

<style src="./campaign-now.css" scoped></style>
<style scoped>
.ext-campnow__rewards {
  display: grid;
  gap: var(--ext-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-campnow__rewards :deep(.ext-badge) {
  margin-inline-start: var(--ext-space-2);
}
.ext-campnow__good .ext-icon {
  color: var(--ext-verdict-run);
}
</style>
