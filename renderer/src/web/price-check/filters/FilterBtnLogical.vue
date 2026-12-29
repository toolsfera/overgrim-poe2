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

<style scoped>
.ext-fchip {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  min-height: var(--ext-control-sm);
  padding: 0 var(--ext-control-sm-pad);
  border-radius: var(--ext-radius);
  border: 1px solid color-mix(in srgb, var(--ext-line) 75%, transparent);
  background: transparent;
  color: var(--ext-muted);
  font-size: var(--ext-control-sm-text);
  line-height: 1.2;
  opacity: 0.62;
  cursor: pointer;
  transition:
    opacity 120ms,
    border-color 120ms,
    background-color 120ms,
    color 120ms;
}
.ext-fchip:hover {
  opacity: 1;
  border-color: var(--ext-bronze);
  color: var(--ext-ink);
}
.ext-fchip[data-active="true"] {
  opacity: 1;
  border-color: color-mix(in srgb, var(--ext-gold) 75%, transparent);
  background: var(--ext-selected);
  color: var(--ext-ink);
}
.ext-fchip__dot {
  flex: none;
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 50%;
  border: 1px solid var(--ext-muted);
  background: transparent;
}
.ext-fchip[data-active="true"] .ext-fchip__dot {
  border-color: var(--ext-gold);
  background: var(--ext-gold);
}
</style>
