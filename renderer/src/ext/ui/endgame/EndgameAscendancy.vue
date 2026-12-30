<template>
  <NeedsBuild v-if="!character" gain="ascendancy" />
  <template v-else-if="report">
    <AppNextActionBanner
      :eyebrow="
        next
          ? t(`endgame.asc.${next.ways.length > 1 ? 'now_either' : 'now'}`)
          : undefined
      "
      :title="next ? pair(next) : t('endgame.asc.full')"
    >
      <TrialWays v-if="next" class="ext-asc__next" :ways="next.ways" />
      <template #side>
        <div class="ext-asc__count" :data-full="!report.missing || undefined">
          <strong>{{ report.used }}</strong>
          <span>{{ t("endgame.asc.of", [ASCENDANCY_POINTS]) }}</span>
          <span class="ext-asc__pips" aria-hidden="true">
            <i
              v-for="n in ASCENDANCY_POINTS"
              :key="n"
              :data-on="n <= report.used || undefined"
            />
          </span>
          <small>{{
            [character.ascendancy, t("endgame.asc.level", [character.level])]
              .filter(Boolean)
              .join(", ")
          }}</small>
        </div>
      </template>
    </AppNextActionBanner>
    <div class="ext-asc__nodes">
      <div class="ext-parts">
        <section v-if="report.taken.length" class="ext-part" data-tone="mine">
          <h4>{{ t("endgame.asc.taken") }}</h4>
          <AppCardGrid round :cells="report.taken.map(cellOf)" />
        </section>
        <section v-if="plan" class="ext-part" data-tone="goal">
          <h4>{{ t("endgame.asc.guide") }}</h4>
          <AppCardGrid
            v-if="report.guideMissing.length"
            round
            :cells="report.guideMissing.map(cellOf)"
          />
          <p v-else>{{ t("endgame.asc.guide_ok") }}</p>
        </section>
      </div>
      <p>
        <template v-if="report.missing">{{
          t("endgame.asc.missing", report.missing)
        }}</template>
        {{ t("endgame.asc.from_build") }}
      </p>
    </div>
  </template>

  <h3 class="ext-asc__where">{{ t("endgame.asc.where") }}</h3>
  <AppTopicBand
    v-for="trial in others"
    :key="trial.points"
    :title="pair(trial)"
    :note="
      report
        ? t(`endgame.asc.${isDone(trial.points) ? 'done' : 'open'}`)
        : undefined
    "
    :class="{ 'ext-asc__done': isDone(trial.points) }"
  >
    <TrialWays :ways="trial.ways" />
  </AppTopicBand>
  <p class="ext-asc__note">{{ t("endgame.asc.note") }}</p>
</template>

<script lang="ts">
export default { name: "ExtEndgameAscendancy" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import {
  loadPassiveNotes,
  loadPassiveTree,
} from "../../adapters/ext-data/load-crafting-data";
import type { PassiveNode } from "../../core/build-plan/passive-tree";
import {
  ASCENDANCY_POINTS,
  ascendancyReport,
} from "../../core/endgame/ascendancy";
import type { AscendancyTrial } from "../../core/endgame/endgame";
import { selectedBuild, selectedPlan } from "../build-checker/selected-build";
import {
  AppTopicBand,
  AppCardGrid,
  AppNextActionBanner,
  type AppCard,
} from "../components";
import { useExtI18n } from "../i18n";
import NeedsBuild from "../missing/NeedsBuild.vue";
import { passiveIcon } from "../passive-icon";
import TrialWays from "./TrialWays.vue";
import { useLoaded, useNames } from "./use-endgame-data";

/** Os pontos de ascendência da build do PoB, o que o guia ainda pede e onde pegar os próximos. */
const props = defineProps<{ trials: readonly AscendancyTrial[] }>();
const { t, locale } = useExtI18n();
const { name } = useNames();
const { data: tree } = useLoaded(loadPassiveTree);
const { data: notes } = useLoaded(loadPassiveNotes);

const character = computed(() => selectedBuild.value?.character);
const plan = selectedPlan;
const report = computed(
  () =>
    tree.value &&
    character.value &&
    ascendancyReport(tree.value, character.value.passives ?? [], plan.value),
);
/** A provação que dá os próximos pontos é a primeira acima do que a build já tem. */
const next = computed(
  () =>
    report.value &&
    props.trials.find((trial) => trial.points > report.value!.used),
);
/** O próximo par já está no alto. */
const others = computed(() =>
  props.trials.filter((trial) => trial !== next.value),
);
const isDone = (points: number) =>
  Boolean(report.value && points <= report.value.used);
const pair = (trial: AscendancyTrial) =>
  t("endgame.asc.points", [trial.points - 1, trial.points]);

function cellOf(node: PassiveNode): AppCard {
  const text = { en: node.name, pt: node.namePt };
  const note = notes.value?.get(node.id);
  return {
    key: node.hash,
    title: name(text),
    image: passiveIcon(note?.icon ?? ""),
    lines: locale.value === "pt" ? note?.pt : note?.en,
  };
}
</script>

<style scoped>
.ext-asc__nodes > p,
.ext-asc__where,
.ext-asc__note {
  margin: 0;
}
.ext-asc__next {
  margin-top: var(--ext-space-3);
}
.ext-asc__count {
  --tone: var(--ext-verdict-caution);
  display: grid;
  justify-items: center;
  gap: var(--ext-space-1);
}
.ext-asc__count[data-full] {
  --tone: var(--ext-verdict-run);
}
.ext-asc__count strong {
  color: var(--tone);
  font: normal 3rem/1 var(--ext-font-display);
}
.ext-asc__pips {
  display: flex;
  gap: var(--ext-space-2);
  padding-block: var(--ext-space-1);
}
.ext-asc__pips i {
  width: 0.625rem;
  height: 0.625rem;
  border: 1px solid var(--ext-field-line);
  transform: rotate(45deg);
}
.ext-asc__pips i[data-on] {
  border-color: var(--tone);
  background: var(--tone);
}
.ext-asc__nodes {
  overflow: hidden;
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-asc__nodes > p {
  padding: var(--ext-space-2) var(--ext-space-5) var(--ext-space-3);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-asc__where {
  margin-top: var(--ext-space-3);
  color: var(--ext-gold);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-asc__done:not(:hover) {
  opacity: var(--ext-dim);
}
.ext-asc__note {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
</style>
