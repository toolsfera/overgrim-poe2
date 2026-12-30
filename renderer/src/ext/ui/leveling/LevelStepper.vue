<template>
  <span class="ext-level">
    <AppButton
      icon-only
      small
      icon="minus"
      :label="t('xp.level_down')"
      :disabled="!known || level <= 1"
      @click="set(level - 1)"
    />
    <AppInput
      :model-value="known ? level : undefined"
      :model-modifiers="{ number: true }"
      type="number"
      min="1"
      max="100"
      width="2.5rem"
      placeholder="?"
      :aria-label="t('xp.level')"
      @update:model-value="set"
      @mousewheel.stop
    />
    <AppButton
      icon-only
      small
      icon="plus"
      :label="t('xp.level_up')"
      :disabled="!known || level >= 100"
      @click="set(level + 1)"
    />
  </span>
</template>

<script setup lang="ts">
import { AppButton, AppInput } from "../components";
import { useExtI18n } from "../i18n";

/** O nível do personagem, para corrigir quando o log não disse o certo. */
defineProps<{ level: number; known: boolean }>();
const emit = defineEmits<{ (event: "level", value: number): void }>();
const { t } = useExtI18n();

function set(value: string | number | undefined) {
  if (typeof value === "number" && value >= 1 && value <= 100) {
    emit("level", Math.round(value));
  }
}
</script>

<style scoped>
.ext-level {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
}
.ext-level :deep(.ext-input) {
  min-height: var(--ext-control-sm);
  padding-inline: 0;
  text-align: center;
}
/* As setas do navegador repetiriam os botões. */
.ext-level :deep(.ext-input)::-webkit-inner-spin-button {
  appearance: none;
}
</style>
