<template>
  <div class="ext-theme ext-settings">
    <AppSection
      :title="t('settings.waystone.presets')"
      :intro="t('settings.waystone.intro')"
      :dirty="waystoneChanged('damagePresetId', 'defensePresetId')"
    >
      <p v-if="loadError" class="ext-settings__error">
        {{ t("waystone.load_error", [loadError]) }}
      </p>
      <template v-else-if="mapConfig">
        <WaystonePresetPicker
          :presets="presets"
          :settings="waystone"
          @update:settings="(next) => setWaystoneSettings(mapConfig!, next)"
        />
        <div class="ext-settings__group">
          <h3>
            {{ t("settings.waystone.overrides")
            }}<unsaved-dot :dirty="waystoneChanged('overrides')" />
          </h3>
          <p class="ext-settings__hint">
            {{ t("settings.waystone.overrides_intro") }}
          </p>
          <WaystoneOverridesEditor
            :mods="areaMods"
            :presets="activePresets"
            :overrides="waystone.overrides"
            @update:overrides="
              (overrides) =>
                setWaystoneSettings(mapConfig!, { ...waystone, overrides })
            "
          />
        </div>
      </template>
    </AppSection>
  </div>
</template>

<script lang="ts">
/** A janela de configurações usa `t(component.name)` como título da página. */
export default { name: "ext.settings.waystone.title" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { Config } from "../../adapters/ee2/config";
import type { ItemCheckWidget } from "../../adapters/ee2/overlay";
import { findWidget } from "../../adapters/ee2/settings";
import {
  selectActivePresets,
  type WaystoneSettings,
} from "../../core/waystone/settings";
import type { WaystonePreset } from "../../core/waystone/types";
import {
  getWaystoneSettings,
  setWaystoneSettings,
} from "../../adapters/ee2-config/waystone-settings";
import { listAreaMods } from "../../adapters/ee2-data/area-mods";
import { loadWaystoneData } from "../../adapters/ext-data/load-waystone-data";
import { AppSection } from "../components";
import { useExtI18n } from "../i18n";
import WaystoneOverridesEditor from "../waystone/WaystoneOverridesEditor.vue";
import WaystonePresetPicker from "../waystone/WaystonePresetPicker.vue";
import { originalOf } from "./unsaved/unsaved-store";

/** O que faz uma pedra-guia ser perigosa para esta build: presets e mudanças por mod. */
const props = defineProps<{ config: Config }>();
const { t } = useExtI18n();

/** Waystone: mora na config do map-check (é o que o veredito lê). */
const mapConfig = computed(
  () => findWidget<ItemCheckWidget>("item-check", props.config)?.maps,
);
const waystone = computed(() =>
  getWaystoneSettings(
    mapConfig.value ?? { profile: 1, showNewStats: false, selectedStats: [] },
  ),
);

const presets = ref<WaystonePreset[]>([]);
const loadError = ref<string | null>(null);
loadWaystoneData().then((result) =>
  result.match(
    (data) => (presets.value = data.presets),
    (error) => (loadError.value = error),
  ),
);
const waystoneBefore = computed(() => {
  const original = originalOf(mapConfig.value);
  return original ? getWaystoneSettings(original) : null;
});

function waystoneChanged(...keys: (keyof WaystoneSettings)[]): boolean {
  const before = waystoneBefore.value;

  if (!before) {
    return false;
  }

  return keys.some(
    (key) =>
      JSON.stringify(waystone.value[key]) !== JSON.stringify(before[key]),
  );
}

const activePresets = computed(() =>
  selectActivePresets(presets.value, waystone.value),
);

const areaMods = listAreaMods();
</script>
