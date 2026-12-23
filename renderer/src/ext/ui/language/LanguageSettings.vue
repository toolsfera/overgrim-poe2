<template>
  <div class="ext-theme ext-lang">
    <ExtField :label="t('language.app')" :dirty="changed('appLanguage')">
      <ExtSelect :model-value="app" @change="setApp">
        <option value="pt">{{ GAME_LANGUAGES.pt }}</option>
        <option value="en">{{ GAME_LANGUAGES.en }}</option>
      </ExtSelect>
    </ExtField>
    <ExtField
      :label="t('language.game')"
      :hint="t('language.game_hint')"
      :dirty="
        changed('autoGameLanguage') ||
        originalOf(config)?.language !== config.language
      "
    >
      <ExtSelect :model-value="game" @change="setGame">
        <option value="">
          {{
            found
              ? t("language.auto_now", [GAME_LANGUAGES[found]])
              : t("language.auto")
          }}
        </option>
        <option
          v-for="(name, code) in GAME_LANGUAGES"
          :key="code"
          :value="code"
        >
          {{ name }}
        </option>
      </ExtSelect>
    </ExtField>
  </div>
</template>

<script lang="ts">
export default { name: "ExtLanguageSettings" };
</script>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { AppConfig, type Config } from "@/web/Config";
import { GAME_LANGUAGES, type GameLanguage } from "@ipc/ext/game-language";
import type { AppLanguage } from "../../core/settings/addon-settings";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { appLanguage } from "../../adapters/ee2-config/app-language";
import { fetchGameLanguage } from "../../adapters/host/game-language";
import { ExtField, ExtSelect } from "../components";
import { useExtI18n } from "../i18n";
import { originalOf } from "../settings/unsaved/unsaved-store";

/** Os dois idiomas: o dos textos, que muda na hora, e o do jogo, que vale depois de salvar. */
const props = defineProps<{ config: Config }>();
const { t } = useExtI18n();

const found = ref<GameLanguage | null>(null);
onMounted(async () => (found.value = await fetchGameLanguage()));

const settings = computed(() => getAddonSettings(props.config));
const app = computed(() => appLanguage(props.config));
const game = computed(() =>
  settings.value.autoGameLanguage ? "" : props.config.language,
);
function changed(key: "appLanguage" | "autoGameLanguage") {
  const before = originalOf(props.config);
  return !!before && getAddonSettings(before)[key] !== settings.value[key];
}

const valueOf = (event: Event) => (event.target as HTMLSelectElement).value;
function setApp(event: Event) {
  const language = valueOf(event) as AppLanguage;
  for (const config of [props.config, AppConfig()])
    setAddonSettings(config, {
      ...getAddonSettings(config),
      appLanguage: language,
    });
}
function setGame(event: Event) {
  const { config } = props;
  const chosen = valueOf(event) as GameLanguage | "";
  setAddonSettings(config, { ...settings.value, autoGameLanguage: !chosen });
  const language = chosen || found.value;
  if (!language) return;
  config.language = language;
  if (language !== "cmn-Hant") config.realm = "pc-ggg";
}
</script>

<style scoped>
.ext-lang {
  display: grid;
  gap: var(--ext-space-3);
  margin-bottom: var(--ext-space-4);
}
</style>
