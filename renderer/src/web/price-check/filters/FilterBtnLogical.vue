<template>
  <button
    type="button"
    class="ext-fchip"
    :data-active="isActive || undefined"
    :title="
      readonly
        ? undefined
        : isActive
          ? msg.search.active_hint
          : msg.search.inactive_hint
    "
    @click="toggle"
  >
    <img v-if="img" :src="img" class="h-4 w-4" />
    <span v-else class="ext-fchip__dot" aria-hidden="true" />
    <span>{{ t(text) }}</span>
    <i
      v-if="collapse"
      class="pl-1 text-xs text-gray-400"
      :class="filter.disabled ? 'fas fa-chevron-down' : 'fas fa-chevron-up'"
    />
  </button>
</template>

<script setup lang="ts">
import { computed, type PropType } from "vue";
import { useI18n } from "vue-i18n";
import { usePricingMessages } from "@/ext/ui/pricing/pricing-messages"; // [ext]

const props = defineProps({
  filter: {
    type: Object as PropType<{ disabled: boolean }>, // will be mutated directly, instead of emit
    required: true,
  },
  text: { type: String, required: true },
  img: { type: String, default: undefined },
  readonly: { type: Boolean, default: undefined },
  active: { type: Boolean, default: undefined },
  collapse: { type: Boolean, default: undefined },
});

const { t } = useI18n();
const msg = usePricingMessages(); // [ext]
const isActive = computed(() =>
  props.active != null ? props.active : !props.filter.disabled,
);

function toggle() {
  const { filter, readonly } = props;
  if (!readonly) {
    filter.disabled = !filter.disabled;
  }
}
</script>

<style scoped src="./filter-chip.css"></style>
<style scoped>
.ext-fchip {
  gap: 0.375rem;
  padding: 0 var(--ext-control-sm-pad);
  cursor: pointer;
}
</style>
