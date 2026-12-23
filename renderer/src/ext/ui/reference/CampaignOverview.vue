<template>
  <section class="ext-over" :aria-label="t('reference.campaign.overview.name')">
    <p class="ext-over__here">
      <template v-if="view.here">
        <ExtIcon name="pin" />
        <strong>{{ areaText(view.here) }}</strong>
        <span
          >{{ t("reference.campaign.act", [view.here.act]) }},
          {{
            t("reference.campaign.overview.area_level", [view.here.level])
          }}</span
        >
      </template>
      <span v-else>{{ t("reference.campaign.overview.no_area") }}</span>
    </p>

    <ul class="ext-stats">
      <ExtStat
        v-for="stat in stats"
        :key="stat.label"
        :icon="stat.icon"
        :label="stat.label"
        :of="String(stat.total)"
        :ratio="(stat.done / stat.total) * 100"
        :tone="stat.done === stat.total ? 'ok' : undefined"
        >{{ stat.done }}</ExtStat
      >
    </ul>

    <div class="ext-stats">
      <ExtStat
        v-for="act in acts"
        :key="act.act"
        tag="button"
        type="button"
        icon="flag"
        :label="t('reference.campaign.act', [act.act])"
        :of="String(act.total)"
        :ratio="(act.done / act.total) * 100"
        :tone="act.done === act.total ? 'ok' : undefined"
        :note="`${percent(act.done, act.total)}, ${bonusOf(act.act)}`"
        :aria-current="act.act === view.here?.act ? 'true' : undefined"
        :hint="t('reference.campaign.overview.go_act', [act.act])"
        @click="emit('act', act.act)"
        >{{ act.done }}</ExtStat
      >
    </div>

    <div v-if="view.behind.length" class="ext-over__behind">
      <h3>
        {{ t("reference.campaign.overview.behind", [view.behind.length]) }}
        <span>{{ t("reference.campaign.overview.behind_hint") }}</span>
      </h3>
      <ul>
        <li v-for="row in behind" :key="row.key">
          <ExtCheckbox
            :aria-label="t('reference.campaign.now.mark', [row.quest])"
            @update:model-value="setRewardTaken(row.reward, true)"
          />
          <button
            type="button"
            :title="t('reference.campaign.overview.find', [row.area])"
            @click="emit('find', row.search)"
          >
            <span class="ext-over__stat">{{ row.text }}</span>
            <span>{{ row.quest }}</span>
            <small>{{ row.area }}</small>
          </button>
        </li>
      </ul>
      <ExtButton
        v-if="view.behind.length > LIMIT"
        small
        variant="ghost"
        :icon="all ? 'chevron-up' : 'chevron-down'"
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
    </div>
  </section>
</template>

<script lang="ts">
export default { name: "ExtCampaignOverview" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import { rewardKey, type CampaignData } from "../../core/reference/areas";
import { campaignOverview } from "../../core/reference/campaign-overview";
import { useExtI18n } from "../i18n";
import { ExtButton, ExtCheckbox, ExtIcon, ExtStat } from "../components";
import { campaignLive, setRewardTaken, takenSet } from "./campaign-live";
import { useCampaignNames } from "./campaign-names";

/** O resumo no topo do guia da campanha: quanto já foi feito e o que ficou para trás. */
const props = defineProps<{
  data: CampaignData;
  /** Lugares de cada ato, sem os filtros da tela. */
  acts: { act: number; done: number; total: number }[];
}>();
const emit = defineEmits<{
  (e: "act", act: number): void;
  (e: "find", area: string): void;
}>();
const { t } = useExtI18n();
const { areaText, questText, bonusText } = useCampaignNames();

/** Quantos bônus esquecidos cabem sem empurrar o guia para fora da tela. */
const LIMIT = 8;
const all = ref(false);

const view = computed(() =>
  campaignOverview(props.data, takenSet(), campaignLive.areaId),
);
const stats = computed(() => {
  const sum = (key: "done" | "total") =>
    props.acts.reduce((n, act) => n + act[key], 0);
  const label = (key: string) => t(`reference.campaign.overview.${key}`);
  return [
    { icon: "star" as const, label: label("bonuses"), ...view.value.rewards },
    { icon: "links" as const, label: label("points"), ...view.value.points },
    { icon: "spirit" as const, label: label("spirit"), ...view.value.spirit },
    {
      icon: "map" as const,
      label: label("places"),
      done: sum("done"),
      total: sum("total"),
    },
  ];
});
const percent = (done: number, total: number) =>
  `${total ? Math.floor((done / total) * 100) : 0}%`;
function bonusOf(act: number) {
  const { done, total } = view.value.byAct.get(act) ?? { done: 0, total: 0 };
  return t("reference.campaign.overview.act_bonus", [done, total]);
}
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
.ext-over {
  display: grid;
  gap: var(--ext-space-3);
  margin: var(--ext-space-2) 0 var(--ext-space-4);
}
.ext-over__here {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--ext-space-2);
  margin: 0;
  color: var(--ext-muted);
}
.ext-over__here i {
  color: var(--ext-gold);
}
.ext-over__here strong {
  color: var(--ext-ink);
  font-family: var(--ext-font-display);
  font-size: 1.0625rem;
  font-weight: normal;
}
.ext-over__behind {
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-over__behind h3 {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--ext-space-2);
  margin: 0 0 var(--ext-space-2);
  color: var(--ext-gold);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-over__behind h3 span {
  color: var(--ext-muted);
  font-family: var(--ext-font-body);
  font-size: 0.8125rem;
}
.ext-over__behind ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr));
  gap: var(--ext-space-2) var(--ext-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-over__behind li {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: start;
  gap: var(--ext-space-2);
}
.ext-over__behind li button {
  display: grid;
  padding: 0;
  border: 0;
  background: none;
  color: var(--ext-ink);
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
}
.ext-over__behind li button:hover span:not(.ext-over__stat) {
  text-decoration: underline;
}
.ext-over__behind small {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-over__stat {
  color: var(--ext-rarity-magic);
}
</style>
