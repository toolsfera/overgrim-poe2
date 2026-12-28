<template>
  <div class="ext-report">
    <section
      v-if="topPriority"
      class="ext-report__decision"
      :data-tone="topPriority.tone"
    >
      <ExtSlot size="2.75rem" :image="topPriority.icon" icon="armour" />
      <div class="ext-report__decision-text">
        <span class="ext-report__decision-kicker">{{
          t("build_checker.next_priority")
        }}</span>
        <strong> {{ topPriority.slotName }} — {{ topPriority.name }} </strong>
        <small>{{ topPriority.reason }}</small>
      </div>
      <ExtButton
        variant="primary"
        small
        icon="arrow-right"
        :label="t('build_checker.see_piece')"
        @click="jumpToPriority"
      />
    </section>
    <p v-else-if="gear.length" class="ext-report__ok">
      <ExtIcon name="check" />
      {{ t("build_checker.decision_ok") }}
    </p>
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
import { gearReport, urgentSlots } from "../../core/build-checker/gear-report";
import { itemIcon, uniqueIcon } from "../../adapters/ee2-data/crafting-text";
import {
  localBaseName,
  localUniqueName,
} from "../../adapters/ee2-data/known-uniques";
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
import { ExtButton, ExtIcon, ExtSlot } from "../components";
import DefenceTiles from "./DefenceTiles.vue";
import GearView, { selectedGearSlot } from "./GearView.vue";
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
const topPriority = computed(() => {
  if (!gear.value.length) return null;
  const urgent = urgentSlots(gear.value);
  const row =
    gear.value.find((r) => urgent.has(r.slot)) ??
    gear.value.find((r) => r.gear === "replace") ??
    gear.value.find((r) => r.gear === "improve");
  if (!row) return null;
  const isUnique = row.item?.rarity === "unique";
  const refName = isUnique
    ? (row.item?.name ?? row.item?.baseType ?? "")
    : (row.current?.name ?? row.item?.baseType ?? "");
  const name = row.item
    ? isUnique
      ? localUniqueName(refName)
      : localBaseName(refName)
    : t("build_checker.hints.empty_slot");
  const reason = row.wanted.length
    ? t("build_checker.decision_gap", [row.matched, row.wanted.length])
    : t(`build_checker.gear.state.${row.gear}`);
  return {
    slot: row.slot,
    slotName: t(`build_checker.slot.${row.slot}`),
    name,
    reason,
    tone: row.gear === "replace" ? "bad" : "warn",
    icon: isUnique ? uniqueIcon(refName) : itemIcon(refName),
  };
});
function jumpToPriority() {
  if (!topPriority.value) return;
  selectedGearSlot.value = topPriority.value.slot;
  tab.value = "gear";
}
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
  gap: var(--ext-space-3);
  /* Os lados se ajustam à largura do relatório, e não à da tela. */
  container-type: inline-size;
}
.ext-report__decision {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-report__decision[data-tone="bad"] {
  border-color: color-mix(in srgb, var(--ext-bronze) 70%, var(--ext-glow));
}
.ext-report__decision[data-tone="bad"] .ext-report__decision-kicker::before {
  content: "";
  display: inline-block;
  width: 0.45rem;
  height: 0.45rem;
  margin-right: 0.35rem;
  border-radius: 50%;
  background: var(--ext-verdict-skip);
  vertical-align: middle;
}
.ext-report__decision-text {
  display: flex;
  flex: 1 1 14rem;
  flex-direction: column;
  min-width: 0;
  line-height: 1.3;
}
.ext-report__decision-kicker {
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
  font-size: var(--ext-text-xs);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.ext-report__decision-text strong {
  color: var(--ext-ink);
  font-size: var(--ext-text-lg);
}
.ext-report__decision-text small {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-report__ok {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  margin: 0;
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  color: var(--ext-ink);
}
</style>
