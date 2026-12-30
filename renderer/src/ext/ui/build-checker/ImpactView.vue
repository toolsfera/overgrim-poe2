<template>
  <section class="ext-impact">
    <p v-if="!build" class="ext-impact__muted">
      {{ t("build_checker.impact.no_build") }}
    </p>
    <div v-else-if="skills.error" class="ext-impact__fail" role="alert">
      <AppIcon name="warning" />
      <p>
        {{ t(`build_checker.impact.errors.${skills.error.kind}`) }}
        <small v-if="skills.error.kind === 'failed' && skills.error.detail">{{
          skills.error.detail
        }}</small>
      </p>
      <AppButton
        v-if="skills.error.kind === 'not-found'"
        :href="POB_DOWNLOAD"
        icon="external"
        :label="t('build_checker.impact.get_pob')"
      />
      <AppButton
        icon="refresh"
        :label="t('build_checker.impact.retry')"
        @click="retry"
      />
    </div>
    <AppLoader
      v-else-if="!skills.data"
      :label="t('build_checker.impact.loading')"
    />

    <p v-else-if="!skill" class="ext-impact__muted">
      {{ t("build_checker.impact.no_skills") }}
    </p>

    <AppMasterDetail v-else ref="layout">
      <template #list>
        <div class="ext-impact__list">
          <h3>{{ t("build_checker.impact.skills") }}</h3>
          <div role="listbox" :aria-label="t('build_checker.impact.skills')">
            <AppSelectableRow
              v-for="item in list"
              :key="item.index"
              :image="artOf(item.name)"
              :name="localGemName(item.name)"
              :note="stateOf(item)"
              :selected="item === skill"
              :quiet="!(item.damage > 0 || helps(item))"
              :hint="
                !stateOf(item) ? t('build_checker.impact.no_math') : undefined
              "
              @click="pick(item.name)"
            />
          </div>
          <p v-if="skills.data.effectiveLife" class="ext-impact__life">
            <AppIcon name="life" />
            {{ t("build_checker.impact.effective_life") }}
            <strong>{{ number(skills.data.effectiveLife) }}</strong>
          </p>
        </div>
      </template>

      <article class="ext-impact__sheet">
        <!-- Fica preso no alto: rolando as listas, ainda se sabe de qual habilidade se fala. -->
        <header class="ext-impact__hero">
          <img :src="artOf(skill.name)" alt="" />
          <h2>{{ localGemName(skill.name) }}</h2>
          <p v-if="skill.damage > 0" class="ext-impact__dps">
            <strong>{{ number(skill.damage) }}</strong>
            {{ t(`build_checker.impact.damage_of.${skill.owner}`) }}
          </p>
        </header>

        <div v-if="skill.damage <= 0" class="ext-impact__note">
          <template v-if="skill.helps">
            <p>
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
            <AppButton
              :label="
                t('build_checker.impact.see_main', {
                  skill: helpedName(skill),
                })
              "
              @click="pick(helped(skill)!.name)"
            />
          </template>
          <p v-else>{{ t("build_checker.impact.no_math") }}</p>
        </div>

        <div v-if="failure" class="ext-impact__fail" role="alert">
          <AppIcon name="warning" />
          <p>{{ t(`build_checker.impact.errors.${failure.kind}`) }}</p>
          <AppButton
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
      </article>
    </AppMasterDetail>
  </section>
</template>

<script lang="ts">
export default { name: "ExtImpactView" };
</script>

<script setup lang="ts">
import { POB_DOWNLOAD } from "./pob-app-store";
import { computed, shallowRef, toRef, useTemplateRef, watch } from "vue";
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
import {
  AppButton,
  AppIcon,
  AppLoader,
  AppSelectableRow,
  AppMasterDetail,
} from "../components";
import { formatNumber, useExtI18n } from "../i18n";
import ImpactMods from "./ImpactMods.vue";
import ImpactSupports from "./ImpactSupports.vue";
import { useImpactQueries } from "./impact-queries";
import { useGainText } from "./impact-text";
import { openSkill } from "./open-skill";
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
  .then((result) => (tiers.value = result.unwrapOr(null)))
  .catch(() => undefined);

const build = selectedBuildForEngine;
const { skills, options, mods, list, skill, slot, retry, choose, leave } =
  useImpactQueries(build, toRef(props, "active"), tiers);

/** A mesma habilidade aberta na aba Gemas; a que o PoB não mede deixa a escolha como estava. */
watch(
  [openSkill, list],
  ([name]) => {
    const open = list.value.find((item) => item.name.split(": ")[0] === name);

    if (open) {
      choose(open.name);
    }
  },
  { immediate: true },
);
const layout = useTemplateRef("layout");

function pick(name: string) {
  openSkill.value = name.split(": ")[0];
  choose(name);
  return layout.value?.reveal();
}

const tips = computed(() => {
  const { data, error } = skills.value;

  if (!build.value || !data || error) {
    return [];
  }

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
const byName = computed(
  () => new Map(props.gems.map((gem) => [gem.name, gem])),
);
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
  ...list.value.flatMap((item) => item.supports.map((support) => support.name)),
  ...[...guide.value.values()].flatMap((names) => [...names]),
]);

function stateOf(item: EngineSkill): string {
  if (item.damage > 0) {
    return `${t("build_checker.impact.dps", { n: number(item.damage) })}, ${t(`build_checker.impact.by.${item.owner}`)}`;
  }

  return item.helps && helps(item)
    ? t("build_checker.impact.helps", {
        gain: gainText(item.helps.gain),
        skill: helpedName(item),
      })
    : "";
}
</script>

<style scoped src="./impact.css"></style>
