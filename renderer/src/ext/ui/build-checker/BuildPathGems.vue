<template>
  <div class="ext-path">
    <AppTabs
      :model-value="shown"
      :tabs="stageTabs"
      :label="t('build_path.stages')"
      @update:model-value="picked = Number($event)"
    />
    <p v-if="liveStage === undefined">{{ t("build_path.no_level") }}</p>
    <ul class="ext-path__skills">
      <li v-for="skill in skills" :key="skill.name" :data-main="skill.main">
        <img v-if="skill.icon" :src="skill.icon" alt="" />
        <div>
          <strong>{{ skill.label }}</strong>
          <small>{{ skill.role }}</small>
          <ol v-if="skill.supports.length">
            <li
              v-for="support in skill.supports"
              :key="support.name"
              :title="t('build_path.gain_hint', { n: support.gain })"
            >
              <img v-if="support.icon" :src="support.icon" alt="" />
              {{ support.label }}
              <span>+{{ support.gain }}%</span>
            </li>
          </ol>
        </div>
      </li>
    </ul>
    <AppCallout v-if="nextText" class="ext-path__next">
      <strong>{{ nextText.title }}</strong>
      <span v-for="line in nextText.lines" :key="line">{{ line }}</span>
    </AppCallout>
    <p>{{ t("build_path.measured") }}</p>
  </div>
</template>

<script lang="ts">
export default { name: "ExtBuildPathGems" };
</script>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { gemIcon, localGemName } from "../../adapters/ee2-data/gem-text";
import {
  stageChanges,
  type BuildPath,
} from "../../core/build-plan/build-paths";
import { gemToCut } from "../../core/reference/gems";
import { AppCallout, AppTabs } from "../components";
import { useExtI18n } from "../i18n";

/** As gemas de cada etapa do caminho, com os suportes na ordem de entrar, e o que muda na seguinte. */
const props = defineProps<{ path: BuildPath; liveStage?: number }>();
const { t } = useExtI18n();

/** A etapa que a pessoa abriu; sem escolha, a do nível dela. */
const picked = ref<number>();
watch(
  () => [props.path, props.liveStage],
  () => (picked.value = undefined),
);
const shown = computed(() => picked.value ?? props.liveStage ?? 0);
const stages = computed(() => props.path.stages);
const stageTabs = computed(() =>
  stages.value.map(({ from }, i) => {
    const next = stages.value[i + 1];
    return {
      value: i,
      label: next
        ? t("build_path.range", [from, next.from - 1])
        : t("build_path.range_last", [from]),
      icon: i === props.liveStage ? ("person" as const) : undefined,
      hint: i === props.liveStage ? t("build_path.here") : undefined,
    };
  }),
);

const gemLabel = (name: string) => localGemName(gemToCut(name));
const skills = computed(() =>
  (stages.value[shown.value]?.skills ?? []).map((skill, i) => ({
    name: skill.name,
    main: i === 0 || undefined,
    label: gemLabel(skill.name),
    icon: gemIcon(skill.name),
    role: t(`build_path.why.${i === 0 ? "main" : skill.why}`),
    supports: skill.supports.map(({ name, gain }) => ({
      name,
      gain,
      label: gemLabel(name),
      icon: gemIcon(gemToCut(name)) ?? gemIcon(name),
    })),
  })),
);

const nextText = computed(() => {
  const now = stages.value[shown.value];
  const next = stages.value[shown.value + 1];

  if (!now || !next) {
    return undefined;
  }

  const { enter, leave, supports } = stageChanges(now, next);
  const list = (names: string[]) => names.map(gemLabel).join(", ");
  const lines = [
    enter.length && t("build_path.enter", [list(enter)]),
    leave.length && t("build_path.leave", [list(leave)]),
    supports.length && t("build_path.add_supports", [list(supports)]),
  ].filter((line): line is string => Boolean(line));
  return lines.length
    ? { title: t("build_path.next", [next.from]), lines }
    : undefined;
});
</script>

<style scoped>
.ext-path {
  display: grid;
  gap: var(--ext-space-3);
}
.ext-path > p {
  margin: 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-path__skills {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr));
  gap: var(--ext-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-path__skills > li {
  display: flex;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-path__skills > li[data-main] {
  border-color: var(--ext-gold);
}
.ext-path__skills > li > img {
  width: 2.5rem;
  height: 2.5rem;
}
.ext-path__skills > li > div {
  flex: 1;
  min-width: 0;
}
.ext-path strong {
  display: block;
  font: normal 1rem/1.3 var(--ext-font-display);
}
.ext-path small {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-path ol {
  display: grid;
  gap: var(--ext-space-1);
  margin: var(--ext-space-2) 0 0;
  padding: 0;
  list-style: none;
  font-size: 0.875rem;
}
.ext-path ol > li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-path ol img {
  width: 1.375rem;
  height: 1.375rem;
}
.ext-path ol span {
  margin-left: auto;
  color: var(--ext-verdict-run);
  font-variant-numeric: tabular-nums;
}
.ext-path__next {
  display: grid;
  gap: var(--ext-space-1);
}
</style>
