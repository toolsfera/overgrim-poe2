<template>
  <span
    v-if="best"
    class="ext-theme ext-ftier"
    :data-stacked="stacked"
    :data-tooltip-title="tooltipTitle"
    :title="tooltipBody"
  >
    <span
      v-if="!noRoll && showsRoll(best)"
      class="ext-ftier__roll"
      :data-level="best.rollLevel"
      >{{ t("crafting.tiers.roll_short") }} {{ best.rollPct }}%</span
    >
    <span class="ext-ftier__grade">
      <TierGrade :row="best" compact />
      <span v-if="rows.length > 1" class="ext-ftier__more"
        >+{{ rows.length - 1 }}</span
      >
    </span>
  </span>
</template>

<script lang="ts">
export default { name: "ExtFilterTierBadge" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { useExtI18n } from "../i18n";
import {
  showsRoll,
  tierTooltipBody,
  tierTooltipTitle,
  type ModTierRow,
} from "./mod-tier-rows";
import TierGrade from "./TierGrade.vue";

/**
 * Nota do mod na linha do filtro do price check, curta para caber ao lado do valor:
 * "Fraco T6". Nos tiers bons aparece também o roll ("roll 82%"). O resto fica na dica do
 * mouse e, por extenso, no Ctrl+E. Um filtro que soma vários mods mostra o melhor deles e "+1".
 */
const props = defineProps<{
  rows: readonly ModTierRow[];
  /** O roll embaixo da nota, e não ao lado. */
  stacked?: boolean;
  /** Só a nota: o roll fica na dica. */
  noRoll?: boolean;
}>();

const { t, locale } = useExtI18n();
const ORDER = ["weak", "fair", "good", "top"];
const best = computed(
  () =>
    [...props.rows].sort(
      (left, right) =>
        ORDER.indexOf(right.grade ?? "") - ORDER.indexOf(left.grade ?? ""),
    )[0],
);
const tooltipTitle = computed(() => tierTooltipTitle(props.rows));
const tooltipBody = computed(() => tierTooltipBody(props.rows, locale.value));
</script>

<style scoped>
.ext-ftier {
  display: inline-flex;
  flex: none;
  align-items: baseline;
  gap: var(--ext-space-3);
  font-size: 0.875rem;
  line-height: 1;
  white-space: nowrap;
  cursor: help;
}
.ext-ftier__grade {
  display: inline-flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  width: 5.5rem;
}
.ext-ftier__roll {
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}
.ext-ftier__roll[data-level="high"] {
  color: var(--ext-verdict-run);
}
.ext-ftier__roll[data-level="low"] {
  color: var(--ext-muted);
}
.ext-ftier[data-stacked="true"] {
  flex-direction: column-reverse;
  align-items: flex-end;
  gap: var(--ext-space-1);
}
.ext-ftier[data-stacked="true"] .ext-ftier__grade {
  justify-content: flex-end;
}
.ext-ftier__more {
  color: var(--ext-muted);
  font-size: 0.85em;
}
</style>
