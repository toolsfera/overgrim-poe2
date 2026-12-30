<template>
  <div class="ext-so" :data-on="on">
    <AppCheckbox
      class="ext-so__check"
      :model-value="on"
      :disabled="!label"
      @update:model-value="$emit('update:on', $event)"
      ><span>{{ label || t("game_search.no_text") }}</span></AppCheckbox
    >
    <span v-if="label" class="ext-so__value">
      <span class="ext-so__min">{{ t("game_search.min_short") }}</span>
      <AppInput
        class="ext-so__num"
        type="number"
        min="0"
        :model-value="min"
        :model-modifiers="{ number: true }"
        :aria-label="t('game_search.min_of', [label])"
        @update:model-value="setMin"
      />
      <span class="ext-so__unit">{{ percent ? "%" : "" }}</span>
    </span>
  </div>
</template>

<script setup lang="ts">
import { useExtI18n } from "../i18n";
import { AppCheckbox, AppInput } from "../components";

/** Uma opção com mínimo. Escrever o número já marca a opção: não precisa de dois cliques. */
const props = defineProps<{
  on: boolean;
  min: number;
  /** Vazio quando os dados do jogo não têm o texto; a opção fica desligada. */
  label: string;
  percent?: boolean;
}>();
const emit = defineEmits<{
  (event: "update:on", value: boolean): void;
  (event: "update:min", value: number): void;
}>();
const { t } = useExtI18n();

function setMin(value: number | string) {
  emit("update:min", typeof value === "number" ? value : 0);

  if (!props.on) {
    emit("update:on", true);
  }
}
</script>

<style scoped>
.ext-so {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-space-1) var(--ext-space-2);
  border-radius: var(--ext-radius);
  break-inside: avoid;
  color: var(--ext-muted);
}
.ext-so[data-on="true"] {
  background: var(--ext-selected);
  color: var(--ext-ink);
}
.ext-so__check {
  flex: 1;
  min-width: 0;
}
.ext-so__value {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: var(--ext-space-1);
}
.ext-so__min {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-so__num {
  width: 4.25rem;
}
.ext-so__unit {
  width: 0.875rem;
  color: var(--ext-muted);
}
</style>
