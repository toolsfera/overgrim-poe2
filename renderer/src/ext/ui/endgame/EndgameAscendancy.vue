<template>
  <div v-if="!character" class="ext-asc__empty">
    <p>{{ t("endgame.asc.no_build") }}</p>
    <ExtButton
      v-if="openWidget"
      variant="primary"
      icon="check"
      :label="t('endgame.asc.open_checker')"
      @click="openWidget('ext-build-checker')"
    />
  </div>
  <template v-else-if="report">
    <ExtNow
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
    </ExtNow>
    <div class="ext-asc__nodes">
      <div class="ext-parts">
        <section v-if="report.taken.length" class="ext-part" data-tone="mine">
          <h4>{{ t("endgame.asc.taken") }}</h4>
          <ul>
            <li v-for="node in report.taken" :key="node.hash">
              {{ nodeName(node) }}
              <small>{{ nodeEnglish(node) }}</small>
            </li>
          </ul>
        </section>
        <section v-if="plan" class="ext-part" data-tone="goal">
          <h4>{{ t("endgame.asc.guide") }}</h4>
          <ul v-if="report.guideMissing.length">
            <li v-for="node in report.guideMissing" :key="node.hash">
              {{ nodeName(node) }}
              <small>{{ nodeEnglish(node) }}</small>
            </li>
          </ul>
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
  <ExtBand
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
  </ExtBand>
  <p class="ext-asc__note">{{ t("endgame.asc.note") }}</p>
</template>

<script lang="ts">
export default { name: "ExtEndgameAscendancy" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { loadPassiveTree } from "../../adapters/ext-data/load-crafting-data";
import type { PassiveNode } from "../../core/build-plan/passive-tree";
import {
  ASCENDANCY_POINTS,
  ascendancyReport,
} from "../../core/endgame/ascendancy";
import type { AscendancyTrial } from "../../core/endgame/endgame";
import { selectedBuild, selectedPlan } from "../build-checker/selected-build";
import { ExtBand, ExtButton, ExtNow } from "../components";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";
import TrialWays from "./TrialWays.vue";
import { useLoaded, useNames } from "./use-endgame-data";

/** Os pontos de ascendência da build do PoB, o que o guia ainda pede e onde pegar os próximos. */
const props = defineProps<{ trials: readonly AscendancyTrial[] }>();
const { t } = useExtI18n();
const { name, english } = useNames();
const openWidget = useOpenWidget();
const { data: tree } = useLoaded(loadPassiveTree);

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
const others = computed(() => props.trials.filter((x) => x !== next.value));
const isDone = (points: number) =>
  Boolean(report.value && points <= report.value.used);
const pair = (trial: AscendancyTrial) =>
  t("endgame.asc.points", [trial.points - 1, trial.points]);
const nodeText = (node: PassiveNode) => ({ en: node.name, pt: node.namePt });
const nodeName = (node: PassiveNode) => name(nodeText(node));
const nodeEnglish = (node: PassiveNode) => english(nodeText(node));
</script>

<style scoped>
.ext-asc__empty {
  display: grid;
  justify-items: start;
  gap: var(--ext-space-3);
}
.ext-asc__empty p,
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
.ext-asc__nodes ul {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-3) var(--ext-space-5);
}
.ext-asc__nodes small {
  display: block;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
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
