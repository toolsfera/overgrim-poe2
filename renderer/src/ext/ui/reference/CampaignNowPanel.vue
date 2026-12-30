<template>
  <div class="ext-theme ext-campnow">
    <AppWindowBanner
      compact
      art="campaign"
      :title="t('reference.campaign.now.name')"
      :intro="live.charName || undefined"
    >
      <template v-if="sourceBadge" #aside>
        <AppBadge
          :tone="sourceBadge.tone"
          :label="sourceBadge.label"
          :hint="sourceBadge.hint"
        />
      </template>
    </AppWindowBanner>

    <AppEmptyState
      v-if="!logOn"
      scene="campaign"
      compact
      :headline="t('reference.campaign.now.waiting_headline')"
      :title="t('missing.log')"
      :description="t('missing.log_gain.campaign')"
    >
      <AppButton
        small
        variant="primary"
        :label="t('missing.log_on')"
        @click="turnLogOn"
      />
      <AppButton
        v-if="openGuide"
        small
        variant="ghost"
        icon="map"
        :label="t('reference.campaign.now.open_guide')"
        @click="open"
      />
    </AppEmptyState>

    <p v-else-if="error" class="ext-campnow__error">
      {{ t("reference.load_error", [error]) }}
    </p>
    <p v-else-if="!data" class="ext-campnow__muted">
      {{ t("reference.loading") }}
    </p>

    <AppEmptyState
      v-else-if="!status"
      scene="campaign"
      compact
      :headline="
        live.source === 'unknown'
          ? t('reference.campaign.now.waiting_headline')
          : t('reference.campaign.now.outside_headline')
      "
      :title="
        live.source === 'unknown'
          ? t('reference.campaign.now.waiting')
          : t('reference.campaign.now.outside')
      "
    >
      <AppButton
        v-if="openGuide"
        small
        variant="ghost"
        icon="map"
        :label="t('reference.campaign.now.open_guide')"
        @click="open"
      />
    </AppEmptyState>

    <template v-else>
      <AppNextActionBanner
        :title="status.areaName"
        :note="
          t(
            awayFromCampaign
              ? 'reference.campaign.now.last_area'
              : 'reference.campaign.act',
            [status.area.act],
          )
        "
      >
        <p v-if="expTone !== 'ok'">{{ expHint }}</p>
        <template #side><AppKeyFigures :figures="figures" /></template>
      </AppNextActionBanner>

      <CampaignNowStop
        v-if="nextStop"
        :next-stop="nextStop"
        :lore-names="loreNames"
        :can-open="Boolean(openGuide)"
        @open="openNextStop"
        @read="openLore"
      />

      <CampaignNowRewards
        :taken="status.takenInAct"
        :total="status.totalInAct"
        :progress="actProgress"
        :pending="pending"
        :last-auto="lastAuto"
        @mark="mark"
      />

      <button
        v-if="status.missedBefore"
        type="button"
        class="ext-part ext-campnow__missed"
        data-tone="care"
        @click="openMissing"
      >
        <AppIcon name="warning" />
        <span>{{
          t("reference.campaign.now.missed_before", [status.missedBefore])
        }}</span>
        <AppIcon name="arrow-right" />
      </button>

      <div class="ext-campnow__actions">
        <ContextualAi topic="campaign" :context="aiContext" />
        <AppButton
          v-if="openGuide && !nextStop"
          icon="map"
          :label="t('reference.campaign.now.open_guide')"
          @click="open"
        />
      </div>
    </template>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import { useExtI18n } from "../i18n";
import { logOn, turnLogOn } from "../missing/game-log";
import ContextualAi from "../ai/ContextualAi.vue";
import { campaignLive as live } from "./campaign-live";
import CampaignNowRewards from "./CampaignNowRewards.vue";
import CampaignNowStop from "./CampaignNowStop.vue";
import { useCampaignNow } from "./use-campaign-now";
import {
  AppBadge,
  AppWindowBanner,
  AppButton,
  AppEmptyState,
  AppKeyFigures,
  AppIcon,
  AppNextActionBanner,
} from "../components";

/** Janela compacta da campanha ao vivo, para deixar aberta num canto enquanto joga. */
export default defineComponent({
  name: "ExtCampaignNowPanel",
  components: {
    ContextualAi,
    AppBadge,
    AppWindowBanner,
    AppButton,
    AppEmptyState,
    AppKeyFigures,
    AppIcon,
    AppNextActionBanner,
    CampaignNowRewards,
    CampaignNowStop,
  },
  setup() {
    const { t } = useExtI18n();
    return { t, live, logOn, turnLogOn, ...useCampaignNow() };
  },
});
</script>

<style src="./campaign-now.css" scoped></style>
<style scoped>
.ext-campnow {
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ext-space-3);
  padding: var(--ext-window-pad);
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  font-size: var(--ext-text-md);
  line-height: 1.5;
}
.ext-campnow__error {
  color: var(--ext-verdict-skip);
}
.ext-campnow__missed {
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--ext-space-3);
  color: var(--ext-ink);
  text-align: start;
}
.ext-campnow__missed > .ext-icon:first-child {
  color: var(--ext-verdict-caution);
}
.ext-campnow__missed:hover {
  color: var(--ext-gold);
}
.ext-campnow__actions > .ext-context-ai[data-open="true"] {
  flex: 1 0 100%;
  min-width: 0;
}
</style>
