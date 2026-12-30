<template>
  <span
    class="ext-inputbox"
    :class="[
      $attrs.class,
      { 'ext-inputbox--icon': mark, 'ext-inputbox--clear': canClear },
    ]"
    :style="[$attrs.style as string, width ? { width } : {}]"
  >
    <AppIcon :name="mark" v-if="mark" class="ext-inputbox__icon" />
    <input
      ref="el"
      v-bind="inputAttrs"
      class="ext-input"
      :type="type"
      :value="shown()"
      spellcheck="false"
      @input="onInput"
    />
    <button
      v-if="canClear && modelValue"
      type="button"
      class="ext-inputbox__clear"
      :title="t('controls.clear')"
      :aria-label="t('controls.clear')"
      @click="clear"
    >
      <AppIcon name="close" />
    </button>
  </span>
</template>

<script lang="ts">
import type { IconName } from "../../icons/icons";
export default { inheritAttrs: false };
</script>
<script setup lang="ts">
import AppIcon from "./AppIcon.vue";
import { computed, ref, useAttrs } from "vue";
import { useExtI18n } from "../../i18n";

/**
 * Campo de uma linha. `v-model.number` e `v-model.trim` funcionam como no campo nativo
 * (vazio continua `""`). Busca já vem com a lupa e o botão de limpar. Classe e estilo vão para a caixa; o resto, para o `<input>`.
 */
const props = withDefaults(
  defineProps<{
    modelValue?: string | number | null;
    modelModifiers?: { number?: boolean; trim?: boolean };
    type?: "text" | "search" | "number" | "url";
    icon?: IconName;
    clearable?: boolean;
    width?: string;
  }>(),
  {
    modelValue: undefined,
    modelModifiers: () => ({}),
    type: "text",
    icon: undefined,
    width: undefined,
  },
);
const emit = defineEmits<{
  // O Vue 3.2 não tem componente genérico; o tipo certo é o do v-model de quem usa.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (event: "update:modelValue", value: any): void;
}>();
const { t } = useExtI18n();
const attrs = useAttrs();
const inputAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});

const mark = computed(
  () => props.icon ?? (props.type === "search" ? "search" : null),
);
const canClear = computed(() => props.clearable || props.type === "search");

const el = ref<HTMLInputElement | null>(null);
defineExpose({ focus: () => el.value?.focus(), el });

/** Com texto ainda na espera (input-debounce.ts), redesenhar a tela não pode apagar o que foi digitado. */
function shown(): string | number {
  const field = el.value as (HTMLInputElement & { composing?: boolean }) | null;
  return field?.composing ? field.value : (props.modelValue ?? "");
}

function onInput(event: Event) {
  const raw = (event.target as HTMLInputElement).value;

  if (props.modelModifiers.number) {
    const value = Number.parseFloat(raw);
    emit("update:modelValue", Number.isNaN(value) ? raw : value);
  } else {
    emit("update:modelValue", props.modelModifiers.trim ? raw.trim() : raw);
  }
}

function clear() {
  emit("update:modelValue", "");
  el.value?.focus();
}
</script>
