<template>
  <label class="ext-check" :aria-disabled="disabled || undefined">
    <input
      type="checkbox"
      role="switch"
      class="ext-switch__track"
      :checked="modelValue"
      :disabled="disabled"
      :aria-label="ariaLabel"
      @change="
        emit('update:modelValue', ($event.target as HTMLInputElement).checked)
      "
    />
    <slot>{{ label }}</slot>
  </label>
</template>

<script setup lang="ts">
/** Liga e desliga uma opção que vale na hora. Para escolher itens de uma lista, ExtCheckbox. */
withDefaults(
  defineProps<{
    modelValue?: boolean;
    label?: string;
    ariaLabel?: string;
    disabled?: boolean;
  }>(),
  { label: undefined, ariaLabel: undefined },
);
const emit = defineEmits<{ (e: "update:modelValue", value: boolean): void }>();
</script>
