<template>
  <div class="ext-report">
    <DefenceTiles :rows="analysis.defences" :level="analysis.character.level" />
    <ReportSwitch v-model="tab" :options="options" />
    <GearView
      v-show="tab === 'gear'"
      :rows="gear"
      :has-guide="Boolean(analysis.slots)"
    />
    <GemView
      v-show="tab === 'gems'"
      :character="analysis.character"
      :findings="analysis.findings"
      :gems="gems"
      :guide-gems="analysis.guideGems"
      @pending="gemsPending = $event"
      @low="gemsLow = $event"
    />
    <ImpactView
      v-show="tab === 'impact'"
      :active="tab === 'impact'"
      :analysis="analysis"
      :gems="gems"
    />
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
import DefenceTiles from "./DefenceTiles.vue";
import GearView from "./GearView.vue";
import GemView from "./GemView.vue";
import ImpactView from "./ImpactView.vue";
import ReportSwitch from "./ReportSwitch.vue";

/**
 * Como o personagem está: as defesas sempre à vista e, em três lados, o equipamento, as gemas e o
 * que mais ajuda cada habilidade. Cada assunto aparece uma vez só.
 */
const props = defineProps<{ analysis: BuildAnalysis }>();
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
  gap: calc(var(--ext-space-4) * 1.25);
  /* Os lados se ajustam à largura do relatório, e não à da tela. */
  container-type: inline-size;
}
</style>
