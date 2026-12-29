<template>
  <section class="ext-impact">
    <p v-if="!build" class="ext-impact__muted">
      {{ t("build_checker.impact.no_build") }}
    </p>
    <div v-else-if="skills.error" class="ext-impact__fail" role="alert">
      <ExtIcon name="warning" />
      <p>
        {{ t(`build_checker.impact.errors.${skills.error.kind}`) }}
        <small v-if="skills.error.kind === 'failed' && skills.error.detail">{{
          skills.error.detail
        }}</small>
      </p>
      <ExtButton
        v-if="skills.error.kind === 'not-found'"
        :href="POB_DOWNLOAD"
        icon="external"
        :label="t('build_checker.impact.get_pob')"
      />
      <ExtButton
        icon="refresh"
        :label="t('build_checker.impact.retry')"
        @click="retry"
      />
    </div>
    <ExtLoader
      v-else-if="!skills.data"
      :label="t('build_checker.impact.loading')"
    />

    <template v-else>
      <header class="ext-impact__source">
        <h3>{{ t("build_checker.impact.skills") }}</h3>
        <span v-if="skills.data.effectiveLife">
          <ExtIcon name="life" /> {{ t("build_checker.impact.effective_life") }}
          <strong>{{ number(skills.data.effectiveLife) }}</strong>
        </span>
      </header>

      <div
        class="ext-impact__skills"
        role="radiogroup"
        :aria-label="t('build_checker.impact.skills')"
      >
        <button
          v-for="item in list"
          :key="item.index"
          type="button"
          role="radio"
          class="ext-chip ext-impact__skill"
          :data-idle="!(item.damage > 0 || helps(item)) || undefined"
          :aria-checked="item === skill"
          :title="
            !stateOf(item) ? t('build_checker.impact.no_math') : undefined
          "
          @click="choose(item.name)"
        >
          <img :src="artOf(item.name)" alt="" />
          <span class="ext-impact__skill-copy">
            <strong>{{ localGemName(item.name) }}</strong>
            <small v-if="stateOf(item)">{{ stateOf(item) }}</small>
          </span>
        </button>
      </div>

      <p v-if="!list.length" class="ext-impact__muted">
        {{ t("build_checker.impact.no_skills") }}
      </p>
      <template v-if="skill">
        <header class="ext-impact__hero">
          <ExtSlot size="2.75rem" :image="artOf(skill.name)" icon="gem" />
          <h2>{{ localGemName(skill.name) }}</h2>
          <p v-if="skill.damage > 0" class="ext-impact__dps">
            <strong>{{ number(skill.damage) }}</strong>
            {{ t(`build_checker.impact.damage_of.${skill.owner}`) }}
          </p>
          <template v-else-if="skill.helps">
            <p class="ext-impact__muted">
              {{
                t(
                  `build_checker.impact.${helps(skill) ? "support_skill" : "support_skill_zero"}`,
                  {
                    skill: helpedName(skill),
                    gain: gainText(skill.helps.gain),
                  },
                )
              }}
            </p>
            <ExtButton
              variant="ghost"
              :label="
                t('build_checker.impact.see_main', {
                  skill: helpedName(skill),
                })
              "
              @click="choose(helped(skill)!.name)"
            />
          </template>
          <p v-else class="ext-impact__muted">
            {{ t("build_checker.impact.no_math") }}
          </p>
        </header>

        <div v-if="failure" class="ext-impact__fail" role="alert">
          <ExtIcon name="warning" />
          <p>{{ t(`build_checker.impact.errors.${failure.kind}`) }}</p>
          <ExtButton
            variant="ghost"
            icon="refresh"
            :label="t('build_checker.impact.retry')"
            @click="retry"
          />
        </div>
        <div v-if="skill.damage > 0" class="ext-impact__sides">
          <ImpactSupports
            :skill="skill"
            :skills="list"
            :slot="slot"
            :options="options.data"
            :loading="options.loading"
            :failed="Boolean(options.error)"
            :gems="byName"
            :known="known"
            :guide="guideOf(skill.name)"
            @leave="leave"
          />
          <ImpactMods
            :report="report"
            :loading="mods.loading"
            :failed="Boolean(mods.error)"
            :skill-name="localGemName(skill.name)"
            :priorities="priorities"
          />
        </div>
      </template>
    </template>
  </section>
</template>

<script lang="ts">
export default { name: "ExtImpactView" };
</script>

<script setup lang="ts">
import { POB_DOWNLOAD } from "./pob-app-store";
import { computed, shallowRef, toRef } from "vue";
import type { EngineSkill } from "@ipc/ext/pob-engine";
import type { BuildAnalysis } from "../../core/build-checker/analyze-build";
import { guideSkillsMissing } from "../../core/build-checker/guide-hints";
import { mergePriorities } from "../../core/build-plan/slot-priorities";
import { changes, modReport } from "../../core/build-checker/impact";
import type { ModTierData } from "../../core/crafting/mod-tiers";
import type { Gem } from "../../core/reference/gems";
import {
  gemIcon,
  genericGemIcon,
  localGemName,
} from "../../adapters/ee2-data/gem-text";
import { loadModTiers } from "../../adapters/ext-data/load-crafting-data";
import { ExtButton, ExtIcon, ExtLoader, ExtSlot } from "../components";
import { formatNumber, useExtI18n } from "../i18n";
import ImpactMods from "./ImpactMods.vue";
import ImpactSupports from "./ImpactSupports.vue";
import { useImpactQueries } from "./impact-queries";
import { useGainText } from "./impact-text";
import { selectedBuildForEngine } from "./selected-build";

/**
 * O que ajuda cada habilidade, medido pelo motor do PoB instalado: quanto cada reforço rende, os que
 * renderiam mais e os mods que valem procurar.
 */
const props = defineProps<{
  analysis: BuildAnalysis;
  gems: Gem[];
  /** Este lado do relatório está à vista: fora dele o motor não é chamado. */
  active: boolean;
}>();
const { t, locale } = useExtI18n();
const gainText = useGainText();
const number = (value: number) =>
  formatNumber(
    value < 10 ? Math.round(value * 10) / 10 : Math.round(value),
    locale.value,
  );

const tiers = shallowRef<ModTierData | null>(null);
loadModTiers()
  .then((r) => (tiers.value = r.unwrapOr(null)))
  .catch(() => undefined);

const build = selectedBuildForEngine;
const { skills, options, mods, list, skill, slot, retry, choose, leave } =
  useImpactQueries(build, toRef(props, "active"), tiers);

const tips = computed(() => {
  const { data, error } = skills.value;
  if (!build.value || !data || error) return [];
  return [
    [
      t("build_checker.impact.source", { level: data.level }),
      t("build_checker.impact.source_hint"),
    ].join(" "),
    data.effectiveLife ? t("build_checker.impact.effective_life_hint") : "",
  ].filter(Boolean);
});
defineExpose({ tips });

const report = computed(() => {
  const { data } = mods.value;
  return data && modReport(data.probes, data.gains);
});
const failure = computed(() => options.value.error ?? mods.value.error);
const byName = computed(() => new Map(props.gems.map((g) => [g.name, g])));
const artOf = (name: string) => gemIcon(name) ?? genericGemIcon(false);
const helps = (item: EngineSkill) => changes(item.helps?.gain ?? 0);
/** A habilidade de maior dano, que esta reforça. */
const helped = (item: EngineSkill) =>
  list.value.find(({ index }) => index === item.helps?.index);
const helpedName = (item: EngineSkill) =>
  localGemName(helped(item)?.name ?? "");

/** O guia inteiro da etapa, pelo nome da habilidade: para ele, nada está equipado. */
const guide = computed(
  () =>
    new Map(
      guideSkillsMissing(
        {
          skills: props.analysis.character.skills.map((group) => ({
            ...group,
            enabled: false,
          })),
        },
        props.analysis.guideGems ?? [],
      ).map(({ name, supports }) => [name, new Set(supports)]),
    ),
);
const priorities = computed(() =>
  mergePriorities(Object.values(props.analysis.slots ?? {})),
);
const guideOf = (name: string) => guide.value.get(name) ?? new Set<string>();
const known = computed(() => [
  ...list.value.flatMap((item) => item.supports.map((s) => s.name)),
  ...[...guide.value.values()].flatMap((names) => [...names]),
]);

function stateOf(item: EngineSkill): string {
  if (item.damage > 0)
    return `${t("build_checker.impact.dps", { n: number(item.damage) })}, ${t(`build_checker.impact.by.${item.owner}`)}`;
  return item.helps && helps(item)
    ? t("build_checker.impact.helps", {
        gain: gainText(item.helps.gain),
        skill: helpedName(item),
      })
    : "";
}
</script>

<style scoped src="./impact.css"></style>
