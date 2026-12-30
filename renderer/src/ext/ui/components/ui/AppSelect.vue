<template>
  <select v-model="value" class="ext-select">
    <slot>
      <option v-if="placeholder" :value="null">{{ placeholder }}</option>
      <option
        v-for="option in options"
        :key="String(option.value)"
        :value="option.value"
        :disabled="option.disabled"
      >
        {{ option.label }}
      </option>
    </slot>
  </select>
</template>

<script setup lang="ts">
import { computed } from "vue";

type Value = string | number | boolean | null | undefined;

/** Lista suspensa. Use `options`; o slot recebe `<option>`/`<optgroup>` quando precisar. */
const props = withDefaults(
  defineProps<{
    modelValue?: Value;
    options?: ReadonlyArray<{
      value: Value;
      label: string;
      disabled?: boolean;
    }>;
    /** Texto da opção vazia (`null`), ex.: "Todas". */
    placeholder?: string;
  }>(),
  { modelValue: undefined, options: () => [], placeholder: undefined },
);
const emit = defineEmits<{
  // O Vue 3.2 não tem componente genérico; o tipo certo é o do v-model de quem usa.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (event: "update:modelValue", value: any): void;
}>();
const value = computed({
  get: () => props.modelValue,
  set: (next) => emit("update:modelValue", next),
});
</script>
