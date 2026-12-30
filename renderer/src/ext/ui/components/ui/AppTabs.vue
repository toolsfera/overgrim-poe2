<template>
  <div
    ref="root"
    class="ext-tabs"
    :class="{ 'ext-tabs--nav': nav }"
    :role="nav ? 'tablist' : 'radiogroup'"
    :aria-label="label"
    @keydown="onKeydown"
  >
    <button
      v-for="(tab, index) in tabs"
      :key="String(tab.value)"
      type="button"
      :role="nav ? 'tab' : 'radio'"
      class="ext-tabs__tab"
      :aria-selected="nav ? tab.value === modelValue : undefined"
      :aria-checked="nav ? undefined : tab.value === modelValue"
      :tabindex="index === activeTabIndex ? 0 : -1"
      :disabled="tab.disabled"
      :title="tab.hint"
      @click="emit('update:modelValue', tab.value)"
    >
      <AppIcon :name="tab.icon" v-if="tab.icon" />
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
import { computed, ref } from "vue";
import type { IconName } from "../../icons/icons";
import AppIcon from "./AppIcon.vue";

/** Abas (`nav`) ou grupo de escolha única com foco móvel e navegação por setas. */
const props = withDefaults(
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
  (event: "update:modelValue", value: any): void;
}>();

const root = ref<HTMLElement | null>(null);
const activeTabIndex = computed(() => {
  const match = props.tabs.findIndex(
    (tab) => tab.value === props.modelValue && !tab.disabled,
  );

  if (match >= 0) {
    return match;
  }

  return props.tabs.findIndex((tab) => !tab.disabled);
});

function onKeydown(event: KeyboardEvent) {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
    return;
  }

  const enabled = props.tabs
    .map((tab, index) => ({ tab, index }))
    .filter(({ tab }) => !tab.disabled);

  if (!enabled.length) {
    return;
  }

  event.preventDefault();
  const currentPos = Math.max(
    0,
    enabled.findIndex(({ index }) => index === activeTabIndex.value),
  );
  let nextPos = currentPos;

  if (event.key === "ArrowRight") {
    nextPos = (currentPos + 1) % enabled.length;
  } else if (event.key === "ArrowLeft") {
    nextPos = (currentPos - 1 + enabled.length) % enabled.length;
  } else if (event.key === "Home") {
    nextPos = 0;
  } else if (event.key === "End") {
    nextPos = enabled.length - 1;
  }

  const next = enabled[nextPos];
  emit("update:modelValue", next.tab.value);
  const buttons = root.value?.querySelectorAll<HTMLButtonElement>("button");
  buttons?.[next.index]?.focus();
}
</script>
