<template>
  <AppTopicBand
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
        :data-state="stateOf(row)"
        :data-slim="!row.places.length || undefined"
      >
        <span class="ext-act__node" aria-hidden="true"
          ><AppIcon
            v-if="NODE_ICON[stateOf(row)]"
            :name="NODE_ICON[stateOf(row)]!"
        /></span>
        <div>
          <strong>{{ row.name }}</strong>
          <small>{{ facts(row) }}</small>
          <AppBadge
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
      <AppButton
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
  </AppTopicBand>
</template>

<script lang="ts">
export default { name: "ExtCampaignAct" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import SightUpdatePanel from "../area/SightUpdatePanel.vue";
import { AppBadge, AppTopicBand, AppButton, AppIcon } from "../components";
import type { IconName } from "../icons/icons";
import { useExtI18n } from "../i18n";
import type { AreaRow } from "./campaign-areas";
import CampaignPlaces from "./CampaignPlaces.vue";

/** Um ato: o caminho pelas áreas, na ordem, com o que há em cada uma. */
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
  props.act.areas.filter((row) => row.places.some((place) => place.reward)),
);
const rest = computed(() => props.act.areas.length - bonus.value.length);
const shown = computed(() =>
  props.brief && !all.value ? bonus.value : props.act.areas,
);
type AreaState = "here" | "done" | "open";
const NODE_ICON: Partial<Record<AreaState, IconName>> = {
  here: "pin",
  done: "check",
};

function stateOf({ area, places }: AreaRow): AreaState {
  if (area.id === props.here) {
    return "here";
  }

  return places.length && places.every(({ row }) => row.state === "done")
    ? "done"
    : "open";
}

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
  position: relative;
  display: grid;
  grid-template-columns: 1.5rem minmax(0, 1fr);
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-3);
  padding: var(--ext-space-3);
  border-radius: var(--ext-radius);
}
.ext-act > li > :last-child {
  grid-column: 2;
}
.ext-act > li[data-slim] {
  padding-block: var(--ext-space-1);
}
.ext-act > li[data-state="here"] {
  background: var(--ext-selected);
}
/* A linha do caminho passa por trás dos pontos, de uma área à outra. */
.ext-act > li::before {
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(var(--ext-space-3) + 0.75rem - 1px);
  width: 2px;
  background: var(--ext-line);
  content: "";
}
.ext-act > li:first-child::before {
  top: 50%;
}
.ext-act > li:last-child::before {
  bottom: 50%;
}
.ext-act__node {
  z-index: 1;
  display: grid;
  place-items: center;
  justify-self: center;
  width: 0.75rem;
  height: 0.75rem;
  border: 2px solid var(--ext-field-line);
  border-radius: 50%;
  background: var(--ext-bg);
  font-size: 0.75rem;
}
[data-state]:not([data-state="open"]) > .ext-act__node {
  width: 1.5rem;
  height: 1.5rem;
}
[data-state="here"] > .ext-act__node {
  border-color: var(--ext-gold);
  color: var(--ext-gold);
}
[data-state="done"] > .ext-act__node {
  border-color: var(--ext-verdict-run);
  color: var(--ext-verdict-run);
}
.ext-act
  > li[data-state="done"]:not(:hover, :focus-within)
  > :not(.ext-act__node) {
  opacity: var(--ext-dim);
}
.ext-act > li[data-slim] strong {
  color: var(--ext-muted);
  font-size: var(--ext-text-md);
  font-weight: normal;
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
    grid-template-columns: 1.5rem 13rem minmax(0, 1fr);
  }
  .ext-act > li > :last-child {
    grid-column: 3;
  }
}
</style>
