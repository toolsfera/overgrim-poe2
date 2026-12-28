<template>
  <section class="ext-over" :aria-label="t('reference.campaign.overview.name')">
    <div class="ext-over__bar">
      <div class="ext-over__here">
        <template v-if="view.here">
          <ExtIcon name="pin" class="ext-over__pin" />
          <div class="ext-over__loc">
            <strong>{{ areaText(view.here) }}</strong>
            <span>
              {{ t("reference.campaign.act", [view.here.act]) }} —
              {{
                t("reference.campaign.overview.area_level", [view.here.level])
              }}
            </span>
          </div>
          <ExtBadge
            v-if="sourceBadge"
            :tone="sourceBadge.tone"
            :label="sourceBadge.label"
          />
        </template>
        <span v-else class="ext-over__empty">{{
          t("reference.campaign.overview.no_area")
        }}</span>
      </div>

      <ul class="ext-over__metrics">
        <li
          v-for="stat in stats"
          :key="stat.label"
          class="ext-over__metric"
          :data-done="stat.done === stat.total || undefined"
        >
          <span class="ext-over__metric-head">
            <ExtIcon :name="stat.icon" />
            <span class="ext-over__metric-label">{{ stat.label }}</span>
            <strong class="ext-over__metric-val"
              >{{ stat.done }}<small>/{{ stat.total }}</small></strong
            >
          </span>
          <span class="ext-over__track" aria-hidden="true">
            <span
              :style="{
                width: `${stat.total ? Math.min(100, (stat.done / stat.total) * 100) : 0}%`,
              }"
            />
          </span>
        </li>
      </ul>
    </div>

    <ExtFold
      v-if="view.behind.length"
      class="ext-over__behind-fold"
      :label="t('reference.campaign.overview.behind', [view.behind.length])"
    >
      <div class="ext-over__behind">
        <p class="ext-over__behind-hint">
          {{ t("reference.campaign.overview.behind_hint") }}
        </p>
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
              <span class="ext-over__quest">{{ row.quest }}</span>
              <small>{{ row.area }}</small>
            </button>
          </li>
        </ul>
        <ExtButton
          v-if="view.behind.length > LIMIT"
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
      </div>
    </ExtFold>
  </section>
</template>

<script lang="ts">
export default { name: "ExtCampaignOverview" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import { AppConfig } from "@/web/Config";
import { rewardKey, type CampaignData } from "../../core/reference/areas";
import { campaignOverview } from "../../core/reference/campaign-overview";
import { useExtI18n } from "../i18n";
import {
  ExtBadge,
  ExtButton,
  ExtCheckbox,
  ExtFold,
  ExtIcon,
} from "../components";
import { campaignLive, setRewardTaken, takenSet } from "./campaign-live";
import { useCampaignNames } from "./campaign-names";

/** O resumo no topo do guia da campanha: quanto já foi feito e o que ficou para trás. */
const props = defineProps<{
  data: CampaignData;
  /** Lugares de cada ato, sem os filtros da tela. */
  acts: { act: number; done: number; total: number }[];
}>();
const emit = defineEmits<{
  (e: "find", area: string): void;
}>();
const { t } = useExtI18n();
const { areaText, questText, bonusText } = useCampaignNames();

/** Mostra poucos bônus esquecidos por padrão para a tabela caber na primeira dobra. */
const LIMIT = 3;
const all = ref(false);

const sourceBadge = computed(() => {
  if (!AppConfig().readClientLog) {
    return {
      tone: "muted" as const,
      label: t("reference.campaign.now.source_log_off"),
    };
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
  gap: var(--ext-space-2);
  margin: var(--ext-space-2) 0 var(--ext-space-3);
}
.ext-over__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2) var(--ext-space-4);
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-over__here {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
  min-width: 0;
}
.ext-over__pin {
  color: var(--ext-gold);
  font-size: 1rem;
}
.ext-over__loc {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--ext-space-2);
}
.ext-over__loc strong {
  color: var(--ext-ink);
  font-family: var(--ext-font-display);
  font-size: 1.0625rem;
  font-weight: normal;
}
.ext-over__loc span,
.ext-over__empty {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-over__metrics {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-over__metric {
  display: grid;
  gap: 4px;
  min-width: 7.5rem;
}
.ext-over__metric-head {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}
.ext-over__metric-head .ext-icon {
  color: var(--ext-bronze);
  font-size: 0.8rem;
}
.ext-over__metric[data-done] .ext-over__metric-head .ext-icon {
  color: var(--ext-verdict-run);
}
.ext-over__metric-label {
  white-space: nowrap;
}
.ext-over__metric-val {
  margin-left: auto;
  color: var(--ext-ink);
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}
.ext-over__metric-val small {
  color: var(--ext-muted);
  font-weight: normal;
}
.ext-over__track {
  height: 2px;
  border-radius: 999px;
  background: var(--ext-line);
  overflow: hidden;
}
.ext-over__track > span {
  display: block;
  height: 100%;
  background: var(--ext-gold);
}
.ext-over__metric[data-done] .ext-over__track > span {
  background: var(--ext-verdict-run);
}
.ext-over__behind {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-over__behind-hint {
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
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
.ext-over__behind li button:hover .ext-over__stat {
  color: var(--ext-gold);
  text-decoration: underline;
}
.ext-over__behind small,
.ext-over__quest {
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}
.ext-over__stat {
  color: var(--ext-ink);
  font-size: var(--ext-text-sm);
}
</style>
