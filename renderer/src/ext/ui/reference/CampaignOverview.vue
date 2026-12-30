<template>
  <AppNextActionBanner
    :eyebrow="view.here && t('reference.campaign.overview.you_are_in')"
    :title="
      view.here ? areaText(view.here) : t('reference.campaign.overview.nowhere')
    "
    :note="
      view.here
        ? [
            t('reference.campaign.act', [view.here.act]),
            t('reference.campaign.overview.area_level', [view.here.level]),
          ].join(', ')
        : t('reference.campaign.overview.no_area')
    "
  >
    <CampaignPlaces
      v-if="herePlaces.length"
      class="ext-over__places"
      :places="herePlaces"
    />
    <template #side><AppKeyFigures :figures="stats" /></template>
    <template
      v-if="sourceBadge || (view.here && view.here.act !== act)"
      #actions
    >
      <AppBadge
        v-if="sourceBadge"
        :tone="sourceBadge.tone"
        :label="sourceBadge.label"
      />
      <AppButton
        v-if="view.here && view.here.act !== act"
        :label="t('reference.campaign.overview.go_act', [view.here.act])"
        @click="emit('act', view.here.act)"
      />
    </template>
  </AppNextActionBanner>
  <LogOff gain="campaign" />

  <AppTopicBand
    v-if="view.behind.length"
    :title="t('reference.campaign.overview.behind', [view.behind.length])"
    :note="t('reference.campaign.overview.behind_hint')"
  >
    <ul class="ext-over__behind">
      <li v-for="row in behind" :key="row.key">
        <AppCompletionCheck
          :label="t('reference.campaign.now.mark', [row.quest])"
          @click="setRewardTaken(row.reward, true)"
        />
        <div>
          <strong>{{ row.text }}</strong>
          <small>
            {{ row.quest }},
            <button
              type="button"
              class="ext-link"
              :title="t('reference.campaign.overview.find', [row.area])"
              @click="emit('find', row.search)"
            >
              {{ row.area }}
            </button>
          </small>
        </div>
      </li>
    </ul>
    <AppButton
      v-if="view.behind.length > LIMIT"
      class="ext-over__more"
      small
      variant="ghost"
      :aria-expanded="all"
      :label="
        t(
          all
            ? 'reference.campaign.overview.less'
            : 'reference.campaign.overview.more',
          [view.behind.length - LIMIT],
        )
      "
      @click="all = !all"
    />
  </AppTopicBand>
</template>

<script lang="ts">
export default { name: "ExtCampaignOverview" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import { rewardKey, type CampaignData } from "../../core/reference/areas";
import { campaignOverview } from "../../core/reference/campaign-overview";
import { useExtI18n } from "../i18n";
import {
  AppBadge,
  AppTopicBand,
  AppButton,
  AppKeyFigures,
  AppNextActionBanner,
  AppCompletionCheck,
} from "../components";
import { logOn } from "../missing/game-log";
import LogOff from "../missing/LogOff.vue";
import { campaignLive, setRewardTaken, takenSet } from "./campaign-live";
import type { AreaRow } from "./campaign-areas";
import { useCampaignNames } from "./campaign-names";
import CampaignPlaces from "./CampaignPlaces.vue";

/** O resumo no topo do guia da campanha: quanto já foi feito e o que ficou para trás. */
const props = defineProps<{
  data: CampaignData;
  /** Lugares de cada ato, sem os filtros da tela. */
  acts: { act: number; done: number; total: number; areas: AreaRow[] }[];
  /** O ato aberto; 0 são todos. */
  act: number;
}>();
const emit = defineEmits<{
  (event: "find", area: string): void;
  (event: "act", act: number): void;
}>();
const { t } = useExtI18n();
const { areaText, questText, bonusText } = useCampaignNames();

/** Mostra poucos bônus esquecidos por padrão para a tabela caber na primeira dobra. */
const LIMIT = 6;
const all = ref(false);

const sourceBadge = computed(() => {
  if (!logOn.value) {
    return null;
  }

  if (campaignLive.source === "live") {
    return {
      tone: "good" as const,
      label: t("reference.campaign.now.source_live"),
    };
  }

  if (campaignLive.source === "historical" && campaignLive.areaId) {
    return {
      tone: "muted" as const,
      label: t("reference.campaign.now.source_historical"),
    };
  }

  return null;
});

const view = computed(() =>
  campaignOverview(props.data, takenSet(), campaignLive.areaId),
);
const herePlaces = computed(
  () =>
    props.acts
      .flatMap((act) => act.areas)
      .find((row) => row.area.id === view.value.here?.id)?.places ?? [],
);
const stats = computed(() => {
  const sum = (key: "done" | "total") =>
    props.acts.reduce((total, act) => total + act[key], 0);
  const { rewards, points, spirit } = view.value;
  const all = {
    bonuses: rewards,
    points,
    spirit,
    places: { done: sum("done"), total: sum("total") },
  };
  return Object.entries(all).map(([key, { done, total }]) => ({
    label: t(`reference.campaign.overview.${key}`),
    value: done,
    total,
    tone: total && done === total ? ("good" as const) : undefined,
  }));
});
const behind = computed(() =>
  view.value.behind
    .slice(0, all.value ? undefined : LIMIT)
    .map(({ area, reward }) => ({
      key: rewardKey(reward),
      reward,
      area: areaText(area),
      search: area.name,
      quest: questText(area, reward),
      text: bonusText(reward).text,
    })),
);
</script>

<style scoped>
.ext-over__places {
  margin-top: var(--ext-space-3);
}
.ext-over__behind {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-over__behind > li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-space-3);
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, var(--ext-ink) 4%, transparent);
}
.ext-over__behind strong {
  display: block;
  color: var(--ext-ink);
  font-weight: 600;
  line-height: 1.35;
}
.ext-over__behind small {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
@container (min-width: 38rem) {
  .ext-over__behind {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@container (min-width: 64rem) {
  .ext-over__behind {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
.ext-over__more {
  justify-self: start;
}
</style>
