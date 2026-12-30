<template>
  <AppCompareCard
    v-if="best"
    class="ext-impact__duel"
    icon="plus"
    :mine="{
      label: t('build_checker.impact.leaves'),
      name: leaving
        ? localGemName(leaving.name)
        : t('build_checker.gems.free_slot'),
      image: leaving && artOf(leaving.name),
      note: leaving
        ? changes(leaving.gain)
          ? t('build_checker.impact.today', { gain: gainText(leaving.gain) })
          : t('build_checker.impact.no_damage')
        : undefined,
    }"
    :goal="{
      label: t('build_checker.impact.enters'),
      name: localGemName(best.name),
      image: artOf(best.name),
    }"
  >
    <template #goal-note>
      <AppBadge v-if="best.inGuide" tone="good">{{
        t("build_checker.impact.in_guide")
      }}</AppBadge>
      <AppAlertIcon v-if="cautions.length" :text="cautions.join('\n\n')" />
    </template>
    <template #goal-end>
      <span class="ext-impact__gain">
        <strong>{{ gainText(best.gain) }}</strong>
        <small>{{ t("build_checker.gems.gain.damage") }}</small>
      </span>
    </template>
  </AppCompareCard>

  <div class="ext-impact__col">
    <section class="ext-impact__part">
      <header class="ext-impact__head">
        <h3>{{ t("build_checker.impact.supports_of", { skill: name }) }}</h3>
        <small>{{ t("build_checker.impact.using_hint") }}</small>
      </header>
      <div class="ext-impact__using">
        <button
          v-for="support in skill.supports"
          :key="support.slot"
          type="button"
          class="ext-chip ext-impact__use"
          :aria-pressed="support.slot === slot"
          @click="emit('leave', support.slot)"
        >
          <img :src="artOf(support.name)" alt="" />
          <span>
            {{ localGemName(support.name) }}
            <small
              >{{
                changes(support.gain)
                  ? t("build_checker.impact.today", {
                      gain: gainText(support.gain),
                    })
                  : t("build_checker.impact.no_damage")
              }}<em v-if="guide.has(support.name)">{{
                t("build_checker.impact.in_guide")
              }}</em></small
            >
          </span>
        </button>
        <button
          type="button"
          class="ext-chip ext-impact__use"
          :aria-pressed="slot === 0"
          @click="emit('leave', 0)"
        >
          <AppIcon name="plus" />
          <span>
            {{ t("build_checker.impact.extra") }}
            <small>{{ t("build_checker.impact.extra_hint") }}</small>
          </span>
        </button>
      </div>
    </section>

    <section class="ext-impact__part">
      <header class="ext-impact__head">
        <h3 :title="t('build_checker.impact.swap_hint')">
          {{
            leaving
              ? t("build_checker.impact.swap", {
                  name: localGemName(leaving.name),
                })
              : t("build_checker.impact.swap_extra")
          }}
        </h3>
      </header>
      <div class="ext-impact__filters">
        <div class="ext-impact__filter">
          <span>{{ t("build_checker.impact.max_tier") }}</span>
          <AppTabs
            :model-value="maxTier"
            :tabs="TIERS.map((n) => ({ value: n, label: String(n) }))"
            :label="t('build_checker.impact.max_tier')"
            @update:model-value="pickedTier = $event"
          />
        </div>
        <AppSwitch
          v-if="report && (report.uncuttable || uncuttable)"
          v-model="uncuttable"
          :label="t('build_checker.impact.uncuttable')"
        />
      </div>
      <AppLoader
        v-if="!report && !failed"
        compact
        :label="t('build_checker.impact.measuring')"
      />
      <template v-else-if="report">
        <p
          v-if="!report.better.some((row) => row.gain > 0)"
          class="ext-impact__muted"
        >
          {{ t("build_checker.impact.none_better") }}
        </p>
        <ul class="ext-list" :data-stale="loading || undefined">
          <li v-for="(row, at) in shown" :key="row.name">
            <ImpactRow
              :gain="row.gain"
              :tone="toneAt(at, row.gain)"
              :max="Math.max(0, report.better[0].gain)"
              :title="hintOf(row.name, row.gain)"
            >
              <template #art><img :src="artOf(row.name)" alt="" /></template>
              {{ localGemName(row.name) }}
              <template #tags>
                <em v-if="row.inGuide" data-guide>{{
                  t("build_checker.impact.in_guide")
                }}</em>
                <em v-if="row.lineage">{{
                  t("build_checker.impact.lineage")
                }}</em>
              </template>
              <template #end>
                <span v-if="row.tier" class="ext-impact__cut">
                  <img :src="genericGemIcon(true)" alt="" />
                  {{ t("build_checker.gems.cut_level", [row.tier]) }}
                </span>
                <BuyButton :item="row.name" kind="gem" />
              </template>
            </ImpactRow>
          </li>
        </ul>
        <div class="ext-impact__foot">
          <AppButton
            v-if="all ? report.better.length > FIRST : hidden > 0"
            small
            variant="ghost"
            :aria-expanded="all"
            :label="
              all
                ? t('build_checker.impact.less')
                : t('build_checker.impact.more', {
                    n: hidden,
                  })
            "
            @click="all = !all"
          />
          <span v-if="report.above" class="ext-impact__muted">{{
            t("build_checker.impact.above", { n: report.above })
          }}</span>
        </div>
        <AppCollapsible
          v-if="report.same.length"
          :label="t('build_checker.impact.same', { n: report.same.length })"
        >
          <AppCallout :text="t('build_checker.impact.same_hint')" />
          <ul class="ext-impact__chips">
            <li
              v-for="row in report.same"
              :key="row.name"
              :title="localGemDescription(row.name)"
            >
              <img :src="artOf(row.name)" alt="" />
              <span>{{ localGemName(row.name) }}</span>
            </li>
          </ul>
        </AppCollapsible>
      </template>
    </section>
  </div>
</template>

<script lang="ts">
export default { name: "ExtImpactSupports" };
</script>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { EngineOptions, EngineSkill } from "@ipc/ext/pob-engine";
import {
  changes,
  damageAdded,
  gainCaution,
  supportReport,
  toneAt,
  usableTier,
} from "../../core/build-checker/impact";
import type { Gem } from "../../core/reference/gems";
import {
  gemIcon,
  genericGemIcon,
  localGemDescription,
  localGemName,
} from "../../adapters/ee2-data/gem-text";
import {
  AppAlertIcon,
  AppBadge,
  AppButton,
  AppCompareCard,
  AppCollapsible,
  AppIcon,
  AppLoader,
  AppCallout,
  AppSwitch,
  AppTabs,
} from "../components";
import { formatNumber, useExtI18n } from "../i18n";
import BuyButton from "../trade/BuyButton.vue";
import ImpactRow from "./ImpactRow.vue";
import { useGainText } from "./impact-text";

/** Os reforços da habilidade: quanto cada um rende e quais renderiam mais no lugar de um deles. */
const props = defineProps<{
  skill: EngineSkill;
  /** Todas as da build: a mais forte diz se o ganho desta pesa. */
  skills: readonly EngineSkill[];
  /** O que sai; 0 é pôr a mais. */
  slot: number;
  options: EngineOptions | null;
  loading: boolean;
  failed?: boolean;
  gems: ReadonlyMap<string, Gem>;
  /** Todos os reforços que a pessoa usa e os que o guia pede agora: dizem o nível de gema dela. */
  known: readonly string[];
  /** Os do guia nesta habilidade. */
  guide: ReadonlySet<string>;
}>();
const emit = defineEmits<{ (event: "leave", slot: number): void }>();
const { t, locale } = useExtI18n();
const gainText = useGainText();
const number = (value: number) => formatNumber(value, locale.value);

const FIRST = 8;
const TIERS = [1, 2, 3, 4, 5];
const all = ref(false);
const uncuttable = ref(false);
/** Escolhido à mão; sem escolha, o nível que a pessoa já alcança. */
const pickedTier = ref<number | null>(null);
const maxTier = computed(
  () => pickedTier.value ?? usableTier(props.gems, props.known),
);
watch(
  () => [props.skill.name, props.slot],
  () => (all.value = false),
);

const artOf = (name: string) => gemIcon(name) ?? genericGemIcon(true);
const name = computed(() => localGemName(props.skill.name));
const leaving = computed(() =>
  props.skill.supports.find((support) => support.slot === props.slot),
);
/** O que a porcentagem esconde: habilidade de pouco dano, ou um reforço que está ali para proteger. */
const cautions = computed(() => {
  const { stronger, guards } = gainCaution(
    props.skill,
    props.skills,
    props.slot,
  );
  return [
    stronger &&
      t("build_checker.impact.weak_skill", {
        damage: number(Math.round(props.skill.damage)),
        name: localGemName(stronger.name),
        top: number(Math.round(stronger.damage)),
      }),
    guards && t("build_checker.impact.guards", { name: localGemName(guards) }),
  ].filter((line): line is string => !!line);
});

/** A dica da linha: o que a gema faz, o ganho em número e o cuidado a tomar. */
function hintOf(name: string, gain: number): string {
  const added = damageAdded(props.skill, gain);
  return [
    localGemDescription(name),
    added > 0 && t("build_checker.impact.added", { n: number(added) }),
    ...cautions.value,
  ]
    .filter(Boolean)
    .join("\n\n");
}

const report = computed(() =>
  props.options
    ? supportReport(props.options.options, props.gems, {
        maxTier: maxTier.value,
        uncuttable: uncuttable.value,
        guide: props.guide,
      })
    : null,
);
/** A troca que mais rende. Enquanto a conta não volta, ou se nada supera, não há o que pôr em destaque. */
const best = computed(() => {
  const top = report.value?.better[0];
  return top && top.gain > 0 && changes(top.gain) ? top : undefined;
});
const shown = computed(() =>
  // Os do guia aparecem sempre, mesmo rendendo menos que os primeiros.
  (report.value?.better ?? []).filter(
    (row, index) => all.value || index < FIRST || row.inGuide,
  ),
);
const hidden = computed(
  () => (report.value?.better.length ?? 0) - shown.value.length,
);
</script>

<style scoped src="./impact.css"></style>
