<template>
  <div
    class="ext-tabs"
    :class="{ 'ext-tabs--nav': nav }"
    role="tablist"
    :aria-label="label"
  >
    <button
      v-for="tab in tabs"
      :key="String(tab.value)"
      type="button"
      role="tab"
      class="ext-tabs__tab"
      :aria-selected="tab.value === modelValue"
      :disabled="tab.disabled"
      :title="tab.hint"
      @click="emit('update:modelValue', tab.value)"
    >
      <ExtIcon :name="tab.icon" v-if="tab.icon" />
      <span
        v-if="tab.dot"
        class="ext-tabs__dot"
        :style="{ background: tab.dot }"
        aria-hidden="true"
      />
      {{ tab.label }}
      <span v-if="tab.count !== undefined" class="ext-tabs__count">{{
        tab.count
      }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import type { IconName } from "../icons/icons";
import ExtIcon from "./ExtIcon.vue";
/** Abas ou filtro de escolha única: uma opção ativa por vez. */
withDefaults(
  defineProps<{
    modelValue?: string | number | boolean | null;
    tabs: ReadonlyArray<{
      value: string | number | boolean | null;
      label: string;
      icon?: IconName;
      /** Cor de um ponto antes do nome (o atributo de uma gema). */
      dot?: string;
      hint?: string;
      count?: number;
      disabled?: boolean;
    }>;
    label?: string;
    /** Troca a tela da janela, em vez de só escolher uma opção. */
    nav?: boolean;
  }>(),
  { modelValue: undefined, label: undefined },
);
const emit = defineEmits<{
  // O Vue 3.2 não tem componente genérico; o tipo certo é o do v-model de quem usa.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (e: "update:modelValue", value: any): void;
}>();
</script>
