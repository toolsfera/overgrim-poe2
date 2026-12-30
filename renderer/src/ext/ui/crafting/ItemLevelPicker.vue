<template>
  <div class="ext-mods__levels">
    {{ t("crafting.mods.item_level") }}
    <button
      v-for="lt in levelTabs"
      :key="lt.value"
      type="button"
      class="ext-chip ext-mods__lvl-chip"
      :aria-pressed="level === lt.value"
      :title="lt.hint"
      @click="itemLevel = lt.value"
    >
      {{ lt.label }}
    </button>
    <AppInput
      v-model.number="itemLevel"
      class="ext-mods__level"
      type="number"
      min="1"
      max="100"
      :aria-label="t('crafting.mods.item_level')"
    />
  </div>
</template>

<script setup lang="ts">
import { AppInput } from "../components";
import { useExtI18n } from "../i18n";

/** O nível do item: atalhos nos degraus que abrem tiers e o campo para qualquer outro. */
defineProps<{
  levelTabs: { value: number; label: string; hint?: string }[];
  /** O nível que vale, já dentro de 1 a 100: é ele que marca o atalho. */
  level: number;
}>();
/** O que está escrito no campo. */
const itemLevel = defineModel<number>("itemLevel", { required: true });
const { t } = useExtI18n();
</script>

<style scoped>
.ext-mods__levels {
  display: flex;
  flex-wrap: wrap;
  margin-inline-start: auto;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-2);
  color: var(--ext-muted);
}
.ext-mods__lvl-chip {
  height: var(--ext-control);
  padding: 0 var(--ext-control-sm-pad);
  font-size: var(--ext-control-sm-text);
  font-variant-numeric: tabular-nums;
}
.ext-mods__level {
  width: 4.5rem;
}
</style>
