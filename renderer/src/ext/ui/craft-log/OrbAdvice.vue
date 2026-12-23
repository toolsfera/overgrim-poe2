<template>
  <section
    v-if="advice"
    class="ext-orb"
    :data-tone="tone"
    :data-quiet="joint?.active.value"
  >
    <h4>
      <ExtIcon :name="ICON[tone]" />{{ t(`craft_log.advice.${advice}.title`) }}
    </h4>
    <p>{{ t(`craft_log.advice.${advice}.why`) }}</p>
    <p v-if="potential && advice !== 'short' && advice !== 'equip'">
      {{ t("quality.potential.open", { n: potential.open }, potential.open)
      }}{{
        t("craft_log.advice.odds", {
          useful: potential.useful,
          total: potential.total,
        })
      }}
    </p>
  </section>
</template>

<script setup lang="ts">
import ExtIcon from "../components/ExtIcon.vue";
import { computed, shallowRef } from "vue";
import type { ItemCategory, ParsedItem } from "@/parser";
import { diagnosisItemOf } from "../../adapters/ee2-item/diagnosis-input";
import { loadModTiers } from "../../adapters/ext-data/load-crafting-data";
import type { ModTierData } from "../../core/crafting/mod-tiers";
import { orbAdvice, type OrbAdvice } from "../../core/crafting/orb-advice";
import { itemPotential } from "../../core/crafting/potential";
import { useFitBuild } from "../build-checker/use-fit-build";
import { useExtI18n } from "../i18n";
import { publishTo, useJointView } from "../pricing/joint-view";
import { useItemComparison } from "../pricing/use-item-comparison";

/** Mais um orbe ou parar? A mesma conta do Ctrl+E, resumida em uma decisão. */
const props = defineProps<{ item: ParsedItem }>();
const { t } = useExtI18n();

const tiers = shallowRef<ModTierData>();
loadModTiers()
  .then((result) => (tiers.value = result.unwrapOr(undefined)))
  .catch(() => undefined);

const { active, candidateMods, currentMods, swap } = useItemComparison(
  () => props.item,
);
const { fitBuild } = useFitBuild(
  () => props.item.category as ItemCategory | undefined,
);

const potential = computed(() =>
  active.value && fitBuild.value && tiers.value
    ? itemPotential({
        item: diagnosisItemOf(props.item, tiers.value),
        build: fitBuild.value,
        tiers: tiers.value,
        candidate: candidateMods.value,
        current: currentMods.value,
      })
    : undefined,
);
const advice = computed<OrbAdvice | undefined>(() =>
  active.value && fitBuild.value && tiers.value
    ? orbAdvice(swap.value, potential.value)
    : undefined,
);

const joint = useJointView();
publishTo("orb", () => advice.value);

const TONE = {
  "equip": "good",
  "equip-more": "good",
  "go": "good",
  "risky": "warn",
  "short": "bad",
  "full": "bad",
} as const;
const ICON = {
  good: "check",
  warn: "question",
  bad: "stop",
} as const;
const tone = computed(() => (advice.value ? TONE[advice.value] : "warn"));
</script>

<style scoped>
.ext-orb {
  --tone: var(--ext-verdict-run);
  display: grid;
  gap: var(--ext-space-1);
  padding: var(--ext-space-2) var(--ext-space-3);
  border: 1px solid color-mix(in srgb, var(--tone) 55%, transparent);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-raised);
  font-size: var(--ext-text-sm);
}
.ext-orb[data-tone="warn"] {
  --tone: var(--ext-verdict-caution);
}
.ext-orb[data-tone="bad"] {
  --tone: var(--ext-verdict-skip);
}
.ext-orb h4 {
  color: var(--tone);
  font: 1rem var(--ext-font-display);
}
.ext-orb h4 i {
  margin-inline-end: var(--ext-space-2);
  font-size: 0.85em;
}
.ext-orb[data-quiet="true"] h4 {
  color: var(--ext-ink);
  font: 0.875rem/1.35 var(--ext-font-body);
}
.ext-orb[data-quiet="true"] h4 i {
  color: var(--tone);
}
.ext-orb p {
  color: var(--ext-muted);
}
</style>
