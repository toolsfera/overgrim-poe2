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
  <section v-else-if="report" class="ext-asc">
    <div class="ext-asc__count" :data-full="!report.missing || undefined">
      <strong>{{ report.used }}</strong>
      <span>
        {{ t("endgame.asc.of", [ASCENDANCY_POINTS]) }}
        <small>{{
          [character.ascendancy, t("endgame.asc.level", [character.level])]
            .filter(Boolean)
            .join(", ")
        }}</small>
      </span>
      <i
        v-for="n in ASCENDANCY_POINTS"
        :key="n"
        :data-on="n <= report.used || undefined"
        aria-hidden="true"
      />
    </div>
    <p>
      {{
        report.missing
          ? t("endgame.asc.missing", report.missing)
          : t("endgame.asc.full")
      }}
      <span>{{ t("endgame.asc.from_build") }}</span>
    </p>
    <dl>
      <div v-if="report.taken.length">
        <dt>{{ t("endgame.asc.taken") }}</dt>
        <dd v-for="node in report.taken" :key="node.hash">
          {{ nodeName(node) }}
          <small>{{ nodeEnglish(node) }}</small>
        </dd>
      </div>
      <div v-if="plan">
        <dt>{{ t("endgame.asc.guide") }}</dt>
        <dd v-for="node in report.guideMissing" :key="node.hash" data-missing>
          {{ nodeName(node) }}
          <small>{{ nodeEnglish(node) }}</small>
        </dd>
        <dd v-if="!report.guideMissing.length">
          {{ t("endgame.asc.guide_ok") }}
        </dd>
      </div>
    </dl>
  </section>

  <section class="ext-trials">
    <h3>{{ t("endgame.asc.where") }}</h3>
    <ol>
      <li
        v-for="trial in trials"
        :key="trial.points"
        :data-state="stateOf(trial.points)"
      >
        <header>
          <strong>{{
            t("endgame.asc.points", [trial.points - 1, trial.points])
          }}</strong>
          <span v-if="stateOf(trial.points) !== 'open'">{{
            t(`endgame.asc.${stateOf(trial.points)}`)
          }}</span>
        </header>
        <div v-for="(way, i) in trial.ways" :key="i">
          <span v-if="i" class="ext-trials__or">{{ t("endgame.asc.or") }}</span>
          <ExtSlot size="2.5rem" :image="itemIcon(way.key)" icon="gem" />
          <p>
            <b>{{ name(way.trial) }}</b>
            <small>{{ english(way.trial) }}</small>
            <RichText :text="way.how" />
          </p>
        </div>
      </li>
    </ol>
    <p class="ext-trials__note">{{ t("endgame.asc.note") }}</p>
  </section>
</template>

<script lang="ts">
export default { name: "ExtEndgameAscendancy" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import { loadPassiveTree } from "../../adapters/ext-data/load-crafting-data";
import type { PassiveNode } from "../../core/build-plan/passive-tree";
import {
  ASCENDANCY_POINTS,
  ascendancyReport,
} from "../../core/endgame/ascendancy";
import type { AscendancyTrial } from "../../core/endgame/endgame";
import { selectedBuild, selectedPlan } from "../build-checker/selected-build";
import { ExtButton, ExtSlot } from "../components";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";
import RichText from "./RichText.vue";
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
const nextPoints = computed(
  () =>
    report.value &&
    props.trials.find((trial) => trial.points > report.value!.used)?.points,
);
function stateOf(points: number): "done" | "next" | "open" {
  if (!report.value) return "open";
  if (points <= report.value.used) return "done";
  return points === nextPoints.value ? "next" : "open";
}
const nodeText = (node: PassiveNode) => ({ en: node.name, pt: node.namePt });
const nodeName = (node: PassiveNode) => name(nodeText(node));
const nodeEnglish = (node: PassiveNode) => english(nodeText(node));
</script>

<style scoped>
.ext-asc,
.ext-asc__empty,
.ext-trials {
  display: grid;
  gap: var(--ext-space-3);
}
.ext-asc__empty {
  justify-items: start;
}
.ext-asc :is(p, dl, dd),
.ext-asc__empty p,
.ext-trials :is(h3, ol, p) {
  margin: 0;
  padding: 0;
}
.ext-asc > p > span,
small {
  color: var(--ext-muted);
}
small {
  font-size: 0.8125rem;
}
.ext-asc__count {
  --tone: var(--ext-verdict-caution);
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-asc__count[data-full] {
  --tone: var(--ext-verdict-run);
}
.ext-asc__count strong {
  color: var(--tone);
  font: normal 3rem/1 var(--ext-font-display);
}
.ext-asc__count > span {
  margin-inline-end: var(--ext-space-4);
  font-size: 1.0625rem;
}
.ext-asc__count small {
  display: block;
}
.ext-asc__count > i {
  width: 1rem;
  height: 1rem;
  border: 1px solid var(--ext-field-line);
  transform: rotate(45deg);
}
.ext-asc__count > i[data-on] {
  border-color: var(--tone);
  background: var(--tone);
}
.ext-asc dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  gap: var(--ext-space-3);
}
.ext-asc dl > div {
  display: grid;
  align-content: start;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-asc dt,
.ext-trials h3 {
  color: var(--ext-gold);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-asc dd small {
  margin-inline-start: var(--ext-space-1);
}
.ext-asc dd[data-missing] {
  color: var(--ext-verdict-caution);
}
.ext-trials {
  margin-top: var(--ext-space-3);
}
.ext-trials ol {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
  gap: var(--ext-space-3);
  list-style: none;
}
.ext-trials li {
  display: grid;
  align-content: start;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border-inline-start: 5px solid var(--ext-field-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-trials li[data-state="next"] {
  border-color: var(--ext-verdict-caution);
  background: linear-gradient(
    100deg,
    color-mix(in srgb, var(--ext-verdict-caution) 20%, var(--ext-bg)),
    color-mix(in srgb, var(--ext-verdict-caution) 3%, var(--ext-bg)) 60%
  );
}
.ext-trials li[data-state="done"]:not(:hover) {
  opacity: var(--ext-dim);
}
.ext-trials header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--ext-space-3);
}
.ext-trials header strong {
  font: normal 1.125rem var(--ext-font-display);
}
.ext-trials header span {
  color: var(--ext-verdict-run);
}
.ext-trials li[data-state="next"] header span {
  color: var(--ext-verdict-caution);
}
.ext-trials li > div {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: start;
  gap: var(--ext-space-1) var(--ext-space-3);
}
.ext-trials li p {
  line-height: 1.45;
}
.ext-trials li p > :is(b, small) {
  font-weight: 600;
}
.ext-trials li p > small {
  margin-inline: var(--ext-space-1) 0;
  font-weight: normal;
}
.ext-trials li p > .ext-rich {
  display: block;
}
.ext-trials__or {
  grid-column: 1 / -1;
  color: var(--ext-muted);
  font-size: 0.875rem;
}
.ext-trials__note {
  color: var(--ext-muted);
  font-size: 0.875rem;
}
</style>
