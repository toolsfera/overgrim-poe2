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
    <p v-else-if="!skills.data" class="ext-impact__muted" role="status">
      <ExtIcon name="spinner" spin /> {{ t("build_checker.impact.loading") }}
    </p>

    <template v-else>
      <header class="ext-impact__source">
        <p>
          {{ t("build_checker.impact.source", { level: skills.data.level }) }}
          <ExtIcon
            name="info"
            class="ext-impact__info"
            role="img"
            :title="t('build_checker.impact.source_hint')"
            :aria-label="t('build_checker.impact.source_hint')"
          />
        </p>
        <span
          v-if="skills.data.effectiveLife"
          :title="t('build_checker.impact.effective_life_hint')"
        >
          <ExtIcon name="life" /> {{ t("build_checker.impact.effective_life") }}
          <strong>{{ number(skills.data.effectiveLife) }}</strong>
        </span>
      </header>

      <div
        class="ext-pieces ext-impact__skills"
        role="group"
        :aria-label="t('build_checker.impact.skills')"
      >
        <button
          v-for="item in list"
          :key="item.index"
          type="button"
          class="ext-piece"
          :aria-pressed="item === skill"
          :title="englishGemName(item.name)"
          @click="choose(item.name)"
        >
          <ExtSlot size="2.75rem" :image="artOf(item.name)" icon="gem" />
          <span>{{ localGemName(item.name) }}</span>
          <span
            class="ext-piece__state"
            :data-idle="!(item.damage > 0 || helps(item)) || undefined"
          >
            {{ stateOf(item) }}
          </span>
        </button>
      </div>

      <template v-if="skill">
        <header class="ext-impact__hero">
          <ExtSlot size="3.5rem" :image="artOf(skill.name)" icon="gem" />
          <h2>
            {{ localGemName(skill.name) }}
            <small>{{ englishGemName(skill.name) }}</small>
          </h2>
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
              :label="
                t('build_checker.impact.see_main', {
                  skill: helpedName(skill),
                })
              "
              @click="choose(helped(skill)!.name)"
            />
          </template>
        </header>

        <ExtNote
          v-if="failure"
          tone="bad"
          :text="t(`build_checker.impact.errors.${failure.kind}`)"
        />
        <div v-if="skill.damage > 0" class="ext-impact__sides">
          <ImpactSupports
            :skill="skill"
            :slot="slot"
            :options="options.data"
            :loading="options.loading"
            :gems="byName"
            :known="known"
            :guide="guideOf(skill.name)"
            @leave="leave"
          />
          <ImpactMods
            :report="report"
            :loading="mods.loading"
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
import { computed, shallowRef, toRef } from "vue";
import type { EngineSkill } from "@ipc/ext/pob-engine";
import type { BuildAnalysis } from "../../core/build-checker/analyze-build";
import { guideSkillsMissing } from "../../core/build-checker/guide-hints";
import { mergePriorities } from "../../core/build-plan/slot-priorities";
import { changes, modReport } from "../../core/build-checker/impact";
import type { ModTierData } from "../../core/crafting/mod-tiers";
import type { Gem } from "../../core/reference/gems";
import {
  englishGemName,
  gemIcon,
  genericGemIcon,
  localGemName,
} from "../../adapters/ee2-data/gem-text";
import { loadModTiers } from "../../adapters/ext-data/load-crafting-data";
import { ExtButton, ExtIcon, ExtNote, ExtSlot } from "../components";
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
const POB_DOWNLOAD =
  "https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/releases";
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
    : t("build_checker.impact.no_math");
}
</script>

<style scoped src="./impact.css"></style>
