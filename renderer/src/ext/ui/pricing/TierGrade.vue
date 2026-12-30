<template>
  <span
    class="ext-grade"
    :data-grade="row.grade"
    :data-compact="compact"
    :data-tooltip-title="compact ? undefined : row.label"
    :title="compact ? undefined : tooltipBody"
  >
    <AppIcon
      name="crown"
      v-if="row.grade === 'top'"
      class="ext-grade__crown"
    />{{ row.gradeText }}
    <span class="ext-grade__tier">{{
      compact ? `T${row.rank}` : row.tier
    }}</span>
  </span>
</template>

<script lang="ts">
export default { name: "ExtTierGrade" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import AppIcon from "../components/ui/AppIcon.vue";
import { useExtI18n } from "../i18n";
import { formatTierTooltipBody } from "./pricing-messages";
import type { ModTierRow } from "./mod-tier-rows";

/**
 * O tier de um mod numa palavra com cor ("Fraco", "Médio", "Bom", "Ótimo"). O número
 * vem ao lado, menor: em PoE o T1 é o melhor, e "T8" sozinho parecia alto.
 */
const props = defineProps<{ row: ModTierRow; compact?: boolean }>();
const { locale } = useExtI18n();
const tooltipBody = computed(() =>
  formatTierTooltipBody(props.row, locale.value),
);
</script>

<style scoped>
.ext-grade {
  display: inline-flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  line-height: 1.1;
  white-space: nowrap;
}
.ext-grade[data-grade="weak"] {
  color: var(--ext-verdict-skip);
}
.ext-grade[data-grade="fair"] {
  color: var(--ext-verdict-caution);
}
.ext-grade[data-grade="good"] {
  color: var(--ext-verdict-run);
}
.ext-grade[data-grade="top"] {
  color: var(--ext-gold);
}
.ext-grade__tier {
  color: var(--ext-muted);
  font-size: 0.85em;
  font-variant-numeric: tabular-nums;
}
/* Em coluna: "T4" e "T10" ocupam o mesmo espaço, e as palavras ficam alinhadas. */
.ext-grade[data-compact="true"] .ext-grade__tier {
  min-width: 1.5rem;
  text-align: right;
}
.ext-grade__crown {
  font-size: 0.8em;
}
</style>
