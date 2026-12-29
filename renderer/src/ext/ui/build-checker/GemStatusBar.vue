<template>
  <div v-if="shown" class="ext-gemstatus">
    <span
      v-for="attr in attrs"
      :key="attr.id"
      class="ext-gemstatus__attr"
      :data-full="attr.full || undefined"
      >{{ attr.label }} <b>{{ attr.value }}</b></span
    >
    <span v-if="low" class="ext-gemstatus__low">
      <ExtIcon name="warning" />
      {{ t("build_checker.gems.low_badge", low, { named: { level } }) }}
    </span>
  </div>
</template>

<script lang="ts">
export default { name: "ExtGemStatusBar" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import {
  ATTRS,
  type SupportCapacity,
} from "../../core/build-checker/gem-overlay";
import { ExtIcon } from "../components";
import { useExtI18n } from "../i18n";

/** Quantos reforços cada atributo ainda aguenta e quantas gemas estão atrasadas de nível. */
const props = defineProps<{
  capacity: SupportCapacity;
  /** Gemas abaixo do nível. */
  low: number;
  /** O nível que elas deviam ter. */
  level: number;
}>();
const { t } = useExtI18n();

const attrs = computed(() =>
  ATTRS.map((id) => {
    const { used, max } = props.capacity[id];
    return {
      id,
      label: t(`build_checker.gems.attr_short.${id}`),
      value: max === undefined ? `${used}` : `${used}/${max}`,
      full: max !== undefined && used >= max,
    };
  }),
);
const shown = computed(
  () =>
    props.low > 0 ||
    ATTRS.some(
      (id) =>
        props.capacity[id].used > 0 || props.capacity[id].max !== undefined,
    ),
);
</script>

<style scoped>
.ext-gemstatus {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-3);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  font-variant-numeric: tabular-nums;
}
.ext-gemstatus b {
  color: var(--ext-ink);
  font-weight: 600;
}
.ext-gemstatus [data-full],
.ext-gemstatus [data-full] b {
  color: var(--ext-verdict-skip);
}
.ext-gemstatus__low {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  margin-inline-start: auto;
  color: var(--ext-verdict-caution);
}
</style>
