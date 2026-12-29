<template>
  <div
    class="ext-fchip"
    :data-active="isActive || undefined"
    :title="isActive ? msg.search.active_hint : msg.search.inactive_hint"
  >
    <button
      type="button"
      class="ext-fchip__label"
      @click="filter.disabled = !filter.disabled"
    >
      <span class="ext-fchip__dot" aria-hidden="true" />
      <span>{{ name }}</span>
    </button>
    <input
      class="ext-fchip__input select-all"
      step="any"
      type="number"
      v-model.number="inputMin"
      @focus="inputFocus"
      @mousedown.right.prevent="clearInput($event, 'min')"
      @blur="inputMinBlur"
      @mousewheel.stop
      :style="{ width: `${1.9 + Math.max(String(inputMin).length, 2)}ch` }"
    />
    <template v-if="'max' in filter">
      <span>–</span>
      <input
        class="ext-fchip__input select-all"
        step="any"
        type="number"
        v-model.number="inputMax"
        @focus="inputFocus"
        @mousedown.right.prevent="clearInput($event, 'max')"
        @mousewheel.stop
        :style="{ width: `${1.9 + Math.max(String(inputMax).length, 2)}ch` }"
        placeholder="…"
      />
    </template>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, computed, ref, watch } from "vue";
import { FilterNumeric } from "./interfaces";
import { usePricingMessages } from "@/ext/ui/pricing/pricing-messages"; // [ext]

export default defineComponent({
  emits: [], // mutates filter
  props: {
    filter: {
      type: Object as PropType<FilterNumeric>,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
  },
  setup(props) {
    const msg = usePricingMessages(); // [ext]
    const isActive = computed(() => !props.filter.disabled); // [ext]
    const _inputMin = ref<number | "">("");
    watch(
      () => props.filter,
      (filter) => {
        _inputMin.value = filter.value;
      },
      { immediate: true },
    );

    const _inputMax = ref<number | "">("");
    watch(
      () => props.filter,
      (filter) => {
        _inputMax.value = filter.max ?? "";
      },
      { immediate: true },
    );

    const inputMin = computed<number | "">({
      get() {
        return _inputMin.value;
      },
      set(value) {
        _inputMin.value = value;
        if (typeof value === "number") {
          props.filter.value = value;
        } else {
          props.filter.value = 0;
        }
      },
    });

    const inputMax = computed<number | "">({
      get() {
        return _inputMax.value;
      },
      set(value) {
        _inputMax.value = value;
        if (typeof value === "number") {
          props.filter.max = value;
        } else {
          props.filter.max = undefined;
        }
      },
    });

    return {
      msg, // [ext]
      isActive, // [ext]
      inputMin,
      inputMax,
      inputFocus(e: FocusEvent) {
        const target = e.target as HTMLInputElement;
        target.select();
        props.filter.disabled = false;
      },
      inputMinBlur() {
        if (typeof _inputMin.value !== "number") {
          _inputMin.value = 0;
          props.filter.disabled = true;
        }
      },
      clearInput(e: MouseEvent, which: "min" | "max") {
        const target = e.target as HTMLInputElement;

        if (which === "min") {
          inputMin.value = "";
        } else {
          inputMax.value = "";
        }

        target.focus();
      },
    };
  },
});
</script>

<style scoped>
.ext-fchip {
  display: inline-flex;
  align-items: center;
  min-height: var(--ext-control-sm);
  border-radius: var(--ext-radius);
  border: 1px solid color-mix(in srgb, var(--ext-line) 75%, transparent);
  background: transparent;
  color: var(--ext-muted);
  font-size: var(--ext-control-sm-text);
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  opacity: 0.62;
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
.ext-fchip__label {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0 0.25rem 0 0.5rem;
  cursor: pointer;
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
.ext-fchip__input {
  text-align: center;
  background: transparent;
  color: inherit;
  padding-right: 0.25rem;
  font-variant-numeric: tabular-nums;
}
.ext-fchip[data-active="true"] .ext-fchip__input {
  color: var(--ext-gold);
  font-weight: 600;
}
.ext-fchip__input:hover,
.ext-fchip__input:focus {
  background: var(--ext-hover);
  border-radius: 2px;
}
.ext-fchip__input::placeholder {
  color: var(--ext-muted);
}
.ext-fchip__input:focus {
  cursor: none;
}
</style>
