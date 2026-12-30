<template>
  <div class="ext-sort" role="group" :aria-label="t('controls.sort')">
    <span class="ext-sort__label">{{ t("controls.sort") }}</span>
    <button
      v-for="option in options"
      :key="option.key"
      type="button"
      class="ext-tabs__tab"
      :aria-selected="option.key === sort.key"
      :aria-pressed="option.key === sort.key"
      :title="option.hint"
      @click="emit('sort', option.key)"
    >
      {{ option.label }}
      <AppIcon
        :name="sort.direction === 'asc' ? 'arrow-up' : 'arrow-down'"
        v-if="option.key === sort.key"
        class="ext-sort__dir"
      />
    </button>
  </div>
</template>

<script setup lang="ts">
import AppIcon from "../ui/AppIcon.vue";
import { useExtI18n } from "../../i18n";

/** Botões de ordenação de uma lista. Clicar no ativo inverte. Par do `useSort`. */
defineProps<{
  sort: { key: string; direction: "asc" | "desc" };
  options: ReadonlyArray<{ key: string; label: string; hint?: string }>;
}>();
const emit = defineEmits<{
  // O Vue 3.2 não tem componente genérico; o tipo certo é o do v-model de quem usa.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (event: "sort", key: any): void;
}>();
const { t } = useExtI18n();
</script>
