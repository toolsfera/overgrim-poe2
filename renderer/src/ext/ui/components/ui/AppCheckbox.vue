<template>
  <label class="ext-check" :aria-disabled="disabled || undefined">
    <input
      type="checkbox"
      class="ext-check__box"
      :checked="checked"
      :indeterminate.prop="indeterminate"
      :disabled="disabled"
      :aria-label="ariaLabel"
      @change="toggle"
    />
    <slot>{{ label }}</slot>
  </label>
</template>

<script setup lang="ts">
import { computed } from "vue";

/** Caixa de marcar. Com `value`, o v-model é a lista dos valores marcados. */
const props = withDefaults(
  defineProps<{
    modelValue?: boolean | unknown[];
    value?: unknown;
    label?: string;
    ariaLabel?: string;
    /** Parte da lista marcada: traço no lugar do visto. */
    indeterminate?: boolean;
    disabled?: boolean;
  }>(),
  { label: undefined, ariaLabel: undefined },
);
const emit = defineEmits<{
  // O Vue 3.2 não tem componente genérico; o tipo certo é o do v-model de quem usa.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (event: "update:modelValue", value: any): void;
}>();

const list = computed(() =>
  Array.isArray(props.modelValue)
    ? (props.modelValue as readonly unknown[])
    : null,
);
const checked = computed(() =>
  list.value ? list.value.includes(props.value) : Boolean(props.modelValue),
);

function toggle(event: Event) {
  const input = event.target as HTMLInputElement;
  const enabled = input.checked;
  emit(
    "update:modelValue",
    list.value
      ? enabled
        ? [...list.value, props.value]
        : list.value.filter((value) => value !== props.value)
      : enabled,
  );
  // Quem usa pode recusar a mudança: o desenho segue o valor, não o clique.
  queueMicrotask(() => (input.checked = checked.value));
}
</script>
