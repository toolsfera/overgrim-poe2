<template>
  <ExtBand
    :title="t('reference.campaign.act', [act.act])"
    :note="t('reference.campaign.levels', act.levels)"
    :progress="act.total ? act.done / act.total : 0"
  >
    <template #note>
      <small>{{
        t("reference.campaign.progress", [act.done, act.total])
      }}</small>
    </template>
    <ul class="ext-act">
      <li
        v-for="row in shown"
        :key="row.area.id"
        :data-here="row.area.id === here || undefined"
      >
        <div>
          <strong>{{ row.name }}</strong>
          <small>{{ facts(row) }}</small>
          <ExtBadge
            v-if="row.area.id === here"
            tone="gold"
            icon="pin"
            :label="t('reference.campaign.here')"
          />
        </div>
        <CampaignPlaces :places="row.places" />
      </li>
    </ul>
    <p v-if="brief && rest" class="ext-act__more">
      {{ t("reference.campaign.only_bonus") }}
      <ExtButton
        small
        variant="ghost"
        :aria-expanded="all"
        :label="
          all
            ? t('reference.campaign.overview.less')
            : t('reference.campaign.see_areas', [act.areas.length])
        "
        @click="all = !all"
      />
    </p>
    <SightUpdatePanel :act="act.act" :areas="act.updateAreas" />
  </ExtBand>
</template>

<script lang="ts">
export default { name: "ExtCampaignAct" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import SightUpdatePanel from "../area/SightUpdatePanel.vue";
import { ExtBadge, ExtBand, ExtButton } from "../components";
import { useExtI18n } from "../i18n";
import type { AreaRow } from "./campaign-areas";
import CampaignPlaces from "./CampaignPlaces.vue";

/** Um ato: as áreas na ordem, com o que há em cada uma. */
const props = defineProps<{
  act: {
    act: number;
    levels: [number, number];
    done: number;
    total: number;
    areas: AreaRow[];
    updateAreas: InstanceType<typeof SightUpdatePanel>["$props"]["areas"];
  };
  /** Id da área em que o personagem está. */
  here?: string;
  /** Com todos os atos na tela, abre só com o que dá bônus permanente. */
  brief?: boolean;
}>();
const { t } = useExtI18n();
const all = ref(false);

const bonus = computed(() =>
  props.act.areas.filter((row) => row.places.some((p) => p.reward)),
);
const rest = computed(() => props.act.areas.length - bonus.value.length);
const shown = computed(() =>
  props.brief && !all.value ? bonus.value : props.act.areas,
);
const facts = ({ area }: AreaRow) =>
  [
    area.town && t("reference.campaign.town"),
    area.level && t("reference.campaign.level_n", [area.level]),
    area.waypoint && t("reference.campaign.waypoint").toLowerCase(),
  ]
    .filter(Boolean)
    .join(", ");
</script>

<style scoped>
.ext-act {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-act > li {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-4);
  padding: var(--ext-space-3);
  border-radius: var(--ext-radius);
}
.ext-act > li:nth-child(odd) {
  background: color-mix(in srgb, var(--ext-ink) 4%, transparent);
}
.ext-act > li[data-here] {
  background: var(--ext-selected);
}
.ext-act strong {
  display: block;
  color: var(--ext-ink);
  font-size: var(--ext-text-lg);
  font-weight: 600;
}
.ext-act small {
  display: block;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-act__more {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
  margin: 0;
  padding-inline: var(--ext-space-3);
  color: var(--ext-muted);
}
@container (min-width: 38rem) {
  .ext-act > li {
    grid-template-columns: 14rem minmax(0, 1fr);
  }
}
</style>
