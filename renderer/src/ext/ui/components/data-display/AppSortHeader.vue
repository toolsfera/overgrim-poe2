<template>
  <button
    type="button"
    class="ext-sorthead"
    :class="{ 'ext-sorthead--on': active }"
    :title="hint ?? t('controls.sort_by', [label])"
    @click="emit('sort', k)"
  >
    <slot>{{ label }}</slot>
    <AppIcon
      :name="
        !active ? 'sort' : sort.direction === 'asc' ? 'arrow-up' : 'arrow-down'
      "
      class="ext-sort__dir"
    />
  </button>
</template>

<script setup lang="ts">
import AppIcon from "../ui/AppIcon.vue";
import { computed } from "vue";
import { useExtI18n } from "../../i18n";

/** Título de coluna que ordena a tabela; fica dentro do `<th>` (com `aria-sort` nele). */
const props = withDefaults(
  defineProps<{
    sort: { key: string; direction: "asc" | "desc" };
    k: string;
    label: string;
    hint?: string;
  }>(),
  { hint: undefined },
);
const emit = defineEmits<{
  // O Vue 3.2 não tem componente genérico; o tipo certo é o do v-model de quem usa.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (event: "sort", key: any): void;
}>();
const { t } = useExtI18n();
const active = computed(() => props.sort.key === props.k);
</script>
