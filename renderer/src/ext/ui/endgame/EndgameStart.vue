<template>
  <AppStageTabs
    v-model="shown"
    :stages="stages"
    :label="t('endgame.start.stages')"
  />
  <AppNextActionBanner
    :image="endgameArt(stage.art)"
    :eyebrow="
      t(shown === current + 1 ? 'endgame.start.here' : 'endgame.start.stage', [
        shown,
        guide.stages.length,
      ])
    "
    :title="say(stage.name)"
  >
    <ol class="ext-start__points">
      <li v-for="(point, i) in stage.points" :key="i">
        <RichText :text="point" />
      </li>
    </ol>
    <template #side>
      <div class="ext-start__until">
        <small>{{ t("endgame.start.until") }}</small>
        <span>{{ say(stage.until) }}</span>
      </div>
    </template>
    <template #actions>
      <AppButton
        :variant="done(stage.id) ? 'default' : 'cta'"
        :icon="done(stage.id) ? 'undo' : 'check'"
        :label="t(done(stage.id) ? 'endgame.undo' : 'endgame.start.next')"
        @click="toggle"
      />
    </template>
  </AppNextActionBanner>

  <AppTopicBand
    :title="t('endgame.start.maps')"
    :note="t('endgame.start.maps_hint')"
  >
    <table class="ext-table ext-table--stack">
      <thead>
        <tr>
          <th>{{ t("endgame.start.map") }}</th>
          <th>{{ t("endgame.start.when") }}</th>
          <th>{{ t("endgame.start.why") }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(map, i) in guide.maps" :key="map.id">
          <th scope="row">
            <span class="ext-start__map">
              <b>{{ i + 1 }}</b>
              <img :src="endgameArt(map.art)" alt="" />
              {{ say(map.name) }}
            </span>
          </th>
          <td :data-label="t('endgame.start.when')">{{ say(map.when) }}</td>
          <td :data-label="t('endgame.start.why')">{{ say(map.why) }}</td>
        </tr>
      </tbody>
    </table>
  </AppTopicBand>

  <AppTopicBand
    :title="t('endgame.start.later')"
    :note="t('endgame.start.later_hint')"
  >
    <ul class="ext-start__later">
      <li v-for="(line, i) in guide.later" :key="i">
        <AppIcon name="warning" /> {{ say(line) }}
      </li>
    </ul>
  </AppTopicBand>

  <AppTopicBand
    :title="t('endgame.start.tiers')"
    :note="t('endgame.start.tiers_hint')"
  >
    <table class="ext-table ext-table--stack ext-table--top">
      <thead>
        <tr>
          <th>{{ t("endgame.start.tier") }}</th>
          <th>{{ t("endgame.start.prepare") }}</th>
          <th>{{ t("endgame.start.use") }}</th>
          <th class="ext-table__num">{{ t("endgame.start.level") }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in guide.tiers" :key="row.tier">
          <th scope="row">{{ span(row.tier) }}</th>
          <td :data-label="t('endgame.start.prepare')">
            <RichText :text="row.prepare" />
          </td>
          <td :data-label="t('endgame.start.use')">{{ say(row.use) }}</td>
          <td class="ext-table__num">{{ span(row.level) }}</td>
        </tr>
      </tbody>
    </table>
  </AppTopicBand>

  <AppTopicBand
    :title="t('endgame.start.risk')"
    :note="t('endgame.start.risk_hint')"
  >
    <table class="ext-table ext-table--stack ext-table--top">
      <thead>
        <tr>
          <th>{{ t("endgame.start.mods") }}</th>
          <th>{{ t("endgame.start.revives") }}</th>
          <th>{{ t("endgame.start.for") }}</th>
          <th class="ext-table__num">{{ t("endgame.start.tablets") }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in guide.risk" :key="row.mods">
          <th scope="row">{{ span(row.mods) }}</th>
          <td :data-label="t('endgame.start.revives')">
            {{ say(row.revives) }}
          </td>
          <td :data-label="t('endgame.start.for')">{{ say(row.use) }}</td>
          <td class="ext-table__num">{{ row.tablets }}</td>
        </tr>
      </tbody>
    </table>
  </AppTopicBand>

  <AppTopicBand
    :title="t('endgame.start.rewards')"
    :note="t('endgame.start.rewards_hint')"
  >
    <TipRows :tips="guide.rewards" />
  </AppTopicBand>
</template>

<script lang="ts">
export default { name: "ExtEndgameStart" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { EndgameGuide } from "../../core/endgame/guide";
import type { EndgameMarks } from "../../core/endgame/progress";
import {
  AppTopicBand,
  AppButton,
  AppIcon,
  AppNextActionBanner,
  AppStageTabs,
} from "../components";
import { useExtI18n } from "../i18n";
import { setEndgameDone } from "./endgame-store";
import RichText from "./RichText.vue";
import TipRows from "./TipRows.vue";
import { endgameArt, useNames } from "./use-endgame-data";

/** Cheguei no fim de jogo, e agora? A ordem das etapas, que mapa abrir e quanto arriscar. */
const props = defineProps<{
  guide: EndgameGuide;
  marks: EndgameMarks;
  char: string;
}>();
const { t } = useExtI18n();
const { say } = useNames();

const mark = (id: string) => `stage:${id}`;
const done = (id: string) => props.marks.done.includes(mark(id));
/** A primeira etapa que falta; com todas feitas, a última. */
const current = computed(() => {
  const open = props.guide.stages.findIndex((stage) => !done(stage.id));
  return open < 0 ? props.guide.stages.length - 1 : open;
});
const shown = ref(current.value + 1);
const stage = computed(() => props.guide.stages[shown.value - 1]);
const stages = computed(() =>
  props.guide.stages.map((stage, i) => ({
    value: i + 1,
    label: String(i + 1),
    note: say(stage.name),
    progress: done(stage.id) ? 1 : 0,
  })),
);

function toggle() {
  const enabled = !done(stage.value.id);
  setEndgameDone(props.char, mark(stage.value.id), enabled);

  if (enabled) {
    shown.value = current.value + 1;
  }
}

/** "6-10" vira "6 a 10". */
const span = (range: string) =>
  range.includes("-") ? t("endgame.start.span", range.split("-")) : range;
</script>

<style scoped>
.ext-start__points,
.ext-start__later {
  display: grid;
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-start__points {
  width: 100%;
  padding-inline-start: var(--ext-space-5);
  list-style: decimal;
}
.ext-start__points ::marker {
  color: var(--ext-muted);
}
.ext-start__map {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-start__map b {
  width: 1ch;
  color: var(--ext-gold);
  font: normal var(--ext-text-lg) var(--ext-font-display);
}
.ext-start__map img {
  width: 2.5rem;
  height: 2.5rem;
}
.ext-start__until {
  display: grid;
  gap: var(--ext-space-1);
  max-width: 18rem;
  padding: var(--ext-pad-box);
  border-radius: var(--ext-radius);
  background: var(--ext-cell);
}
.ext-start__later .ext-icon {
  margin-inline-end: var(--ext-space-1);
  color: var(--ext-verdict-caution);
}
</style>
