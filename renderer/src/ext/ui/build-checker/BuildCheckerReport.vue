<template>
  <div class="ext-report">
    <section v-if="analysis.defences.length" class="ext-report__section">
      <h3>{{ t("build_checker.defence.title") }}</h3>
      <DefenceTiles
        :rows="analysis.defences"
        :level="analysis.character.level"
        quiet
      />
    </section>

    <section class="ext-report__section">
      <h3>{{ t("build_checker.report_title") }}</h3>
      <div>
        <ReportSwitch v-model="tab" :options="options" />
        <GearView
          v-show="tab === 'gear'"
          :rows="gear"
          :has-guide="Boolean(analysis.slots)"
        />
        <GemView
          v-show="tab === 'gems'"
          class="ext-report__panel"
          ref="gemView"
          :character="analysis.character"
          :findings="analysis.findings"
          :gems="gems"
          :guide-gems="analysis.guideGems"
          @pending="gemsPending = $event"
          @low="gemsLow = $event"
        />
        <ImpactView
          v-show="tab === 'impact'"
          class="ext-report__panel"
          ref="impactView"
          :active="tab === 'impact'"
          :analysis="analysis"
          :gems="gems"
        />
      </div>
    </section>
    <footer v-if="!externalTips && tips.length">
      <BuildReportTips :notes="tips" />
    </footer>
  </div>
</template>

<script lang="ts">
import { ref } from "vue";

/** A aba escolhida fica enquanto o app estiver aberto. */
const tab = ref("gear");
export default { name: "ExtBuildCheckerReport" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { BuildAnalysis } from "../../core/build-checker/analyze-build";
import { gearReport } from "../../core/build-checker/gear-report";
import {
  gearNote,
  gemsNote,
  type ReportNote,
} from "../../core/build-checker/report-note";
import type { BaseItem } from "../../core/reference/bases";
import type { Gem } from "../../core/reference/gems";
import { isKnownGem } from "../../adapters/ee2-data/gem-text";
import {
  loadBases,
  loadGems,
} from "../../adapters/ext-data/load-crafting-data";
import { useExtI18n } from "../i18n";
import BuildReportTips from "./BuildReportTips.vue";
import DefenceTiles from "./DefenceTiles.vue";
import GearView from "./GearView.vue";
import GemView from "./GemView.vue";
import ImpactView from "./ImpactView.vue";
import ReportSwitch from "./ReportSwitch.vue";

/**
 * Como o personagem está: as defesas sempre à vista e, em três lados, o equipamento, as gemas e o
 * que mais ajuda cada habilidade. Cada assunto aparece uma vez só.
 */
const props = defineProps<{
  analysis: BuildAnalysis;
  externalTips?: boolean;
}>();
const { t } = useExtI18n();

const bases = ref<BaseItem[]>([]);
const gems = ref<Gem[]>([]);
loadBases()
  .then((r) => {
    if (r.isOk()) bases.value = r.value;
  })
  .catch(() => undefined);
loadGems()
  .then((r) => {
    if (r.isOk()) gems.value = r.value.filter((g) => isKnownGem(g.name));
  })
  .catch(() => undefined);

const gear = computed(() =>
  bases.value.length
    ? gearReport(
        props.analysis.character,
        bases.value,
        props.analysis.slots,
        props.analysis.levelingGap,
      )
    : [],
);
const gemsPending = ref(0);
const gemsLow = ref(0);
const gemView = ref<InstanceType<typeof GemView> | null>(null);
const impactView = ref<InstanceType<typeof ImpactView> | null>(null);
const tips = computed(() => {
  if (tab.value === "gems") return gemView.value?.tips ?? [];
  if (tab.value === "impact") return impactView.value?.tips ?? [];
  return [];
});
defineExpose({ tips });

const options = computed(() => {
  const gearPending = gear.value.filter((row) => row.gear !== "good").length;
  const option = (
    id: "gear" | "gems",
    art: "bases" | "gems",
    { key, n, count }: ReportNote,
  ) => ({
    value: id,
    art,
    count,
    label: t(`build_checker.${id}.tab`),
    note: t(`build_checker.${id}.${key}`, { n }, n),
  });
  return [
    option(
      "gear",
      "bases",
      gearNote(gearPending, Boolean(props.analysis.slots)),
    ),
    option(
      "gems",
      "gems",
      gemsNote(
        gemsPending.value,
        gemsLow.value,
        Boolean(props.analysis.guideGems),
      ),
    ),
    {
      value: "impact",
      art: "impact" as const,
      label: t("build_checker.impact.tab"),
      note: t("build_checker.impact.note"),
    },
  ];
});
</script>

<style scoped>
.ext-report {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-4);
  container: build-report / inline-size;
  --ext-report-surface: var(--ext-panel-raised);
  --ext-report-hairline: 1px solid
    color-mix(in srgb, var(--ext-line), transparent);
}
.ext-report__section {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-report__section h3 {
  margin: 0;
  color: var(--ext-muted);
  font: normal 0.9375rem var(--ext-font-display);
}
.ext-report__panel {
  min-width: 0;
  padding: var(--ext-space-3);
  border-radius: 0 0 var(--ext-radius) var(--ext-radius);
  background: var(--ext-report-surface);
}
</style>
