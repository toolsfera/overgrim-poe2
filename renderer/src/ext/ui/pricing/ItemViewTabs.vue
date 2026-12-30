<template>
  <div class="ext-theme ext-view-tabs">
    <AppTabs
      :model-value="modelValue"
      :tabs="[
        { value: 'price', label: t('item_views.price') },
        { value: 'side', label: t('item_views.side') },
      ]"
      @update:model-value="emit('update:modelValue', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import { AppTabs } from "../components";
import { useExtI18n } from "../i18n";

/** Preço ou item, em tela estreita demais para os dois lado a lado. */
defineProps<{ modelValue: "price" | "side" }>();
const emit = defineEmits<{
  (event: "update:modelValue", value: "price" | "side"): void;
}>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-view-tabs {
  padding: var(--ext-space-3) var(--ext-space-4) 0;
  background: var(--ext-panel-surface);
}
</style>
