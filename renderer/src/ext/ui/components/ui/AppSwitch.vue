<template>
  <label class="ext-check" :aria-disabled="disabled || undefined">
    <input
      type="checkbox"
      role="switch"
      class="ext-switch__track"
      :checked="modelValue"
      :disabled="disabled"
      :aria-label="ariaLabel"
      @change="change($event.target as HTMLInputElement)"
    />
    <slot>{{ label }}</slot>
  </label>
</template>

<script setup lang="ts">
import { nextTick } from "vue";

/** Liga e desliga uma opção que vale na hora. Para escolher itens de uma lista, AppCheckbox. */
const props = withDefaults(
  defineProps<{
    modelValue?: boolean;
    label?: string;
    ariaLabel?: string;
    disabled?: boolean;
  }>(),
  { label: undefined, ariaLabel: undefined },
);
const emit = defineEmits<{
  (event: "update:modelValue", value: boolean): void;
}>();

/** Quem usa pode perguntar antes de ligar: até o sim, a chave volta para o lugar. */
async function change(input: HTMLInputElement) {
  emit("update:modelValue", input.checked);
  await nextTick();
  input.checked = props.modelValue;
}
</script>
