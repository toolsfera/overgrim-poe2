<template>
  <div class="ext-preset-picker">
    <label v-for="axis in axes" :key="axis.key" class="ext-preset-picker__row">
      <span class="ext-preset-picker__label">{{ t(axis.label) }}</span>
      <AppSelect
        class="ext-preset-picker__select"
        :model-value="settings[axis.key] ?? ''"
        @change="choose(axis.key, $event)"
      >
        <option value="">{{ t("waystone.none") }}</option>
        <option
          v-for="preset in axis.presets"
          :key="preset.id"
          :value="preset.id"
        >
          {{ localize(preset.name, locale) }}
        </option>
      </AppSelect>
    </label>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { WaystoneSettings } from "../../core/waystone/settings";
import type { WaystonePreset } from "../../core/waystone/types";
import { localize, useExtI18n } from "../i18n";
import { AppSelect } from "../components";

/** Escolha dos presets de dano e de defesa. Usado no veredito e nas configurações. */
const props = defineProps<{
  presets: WaystonePreset[];
  settings: WaystoneSettings;
}>();

const emit = defineEmits<{
  (event: "update:settings", settings: WaystoneSettings): void;
}>();

const { t, locale } = useExtI18n();

type AxisKey = "damagePresetId" | "defensePresetId";

const axes = computed(() => [
  {
    key: "damagePresetId" as AxisKey,
    label: "waystone.damage",
    presets: props.presets.filter((preset) => preset.axis === "damage"),
  },
  {
    key: "defensePresetId" as AxisKey,
    label: "waystone.defense",
    presets: props.presets.filter((preset) => preset.axis === "defense"),
  },
]);

function choose(key: AxisKey, event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  emit("update:settings", { ...props.settings, [key]: value || null });
}
</script>

<style scoped>
/* Grade: rótulos numa coluna e selects da mesma largura, alinhados. */
.ext-preset-picker {
  display: grid;
  grid-template-columns: max-content minmax(0, 16rem);
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-2);
}
.ext-preset-picker__row {
  display: contents;
}
.ext-preset-picker__label {
  color: var(--ext-muted);
}
.ext-preset-picker__select {
  width: 100%;
}
</style>
