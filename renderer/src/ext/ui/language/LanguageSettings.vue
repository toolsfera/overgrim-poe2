<template>
  <div class="ext-theme ext-lang">
    <AppField :label="t('language.app')" :dirty="changed('appLanguage')">
      <AppSelect :model-value="app" @change="setApp">
        <option value="pt">{{ GAME_LANGUAGES.pt }}</option>
        <option value="en">{{ GAME_LANGUAGES.en }}</option>
      </AppSelect>
    </AppField>
    <AppField
      :label="t('language.game')"
      :hint="t('language.game_hint')"
      :dirty="
        changed('autoGameLanguage') ||
        originalOf(config)?.language !== config.language
      "
    >
      <AppSelect :model-value="game" @change="setGame">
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
      </AppSelect>
    </AppField>
    <!-- O jogo deixa a interface num idioma e estes nomes em inglês. -->
    <fieldset v-if="config.language !== 'en'" class="ext-lang__names">
      <legend>
        {{ t("language.english") }}<unsaved-dot :dirty="namesChanged" />
      </legend>
      <AppSwitch
        v-for="key in NAMES"
        :key="key"
        :model-value="settings.englishNames[key]"
        :disabled="followed"
        :label="t(`language.english_${key}`)"
        @update:model-value="setNames({ [key]: $event })"
      />
      <small>{{
        t(followed ? "language.english_auto" : "language.english_manual")
      }}</small>
    </fieldset>
  </div>
</template>

<script lang="ts">
export default { name: "ExtLanguageSettings" };
</script>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { AppConfig, type Config } from "../../adapters/ee2/config";
import {
  GAME_LANGUAGES,
  type EnglishNames,
  type GameFilesResponse,
  type GameLanguage,
} from "@ipc/ext/game-language";
import type { AppLanguage } from "../../core/settings/addon-settings";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { appLanguage } from "../../adapters/ee2-config/app-language";
import { fetchGameFiles } from "../../adapters/host/game-language";
import { AppField, AppSelect, AppSwitch } from "../components";
import { useExtI18n } from "../i18n";
import { originalOf } from "../settings/unsaved/unsaved-store";

/** Os dois idiomas: o dos textos, que muda na hora, e o do jogo, que vale depois de salvar. */
const props = defineProps<{ config: Config }>();
const { t } = useExtI18n();

const NAMES = ["items", "skills"] as const;
const files = ref<GameFilesResponse | null>(null);
const found = computed(() => files.value?.language ?? null);
onMounted(async () => (files.value = await fetchGameFiles()));

const settings = computed(() => getAddonSettings(props.config));
const app = computed(() => appLanguage(props.config));
const game = computed(() =>
  settings.value.autoGameLanguage ? "" : props.config.language,
);
/** No automático, com o arquivo do jogo achado, quem manda são as opções de lá. */
const followed = computed(
  () => settings.value.autoGameLanguage && found.value !== null,
);
const namesChanged = computed(() => {
  const before = originalOf(props.config);

  if (!before) {
    return false;
  }

  const names = getAddonSettings(before).englishNames;
  return NAMES.some((key) => names[key] !== settings.value.englishNames[key]);
});

function setNames(names: Partial<EnglishNames>) {
  const { config } = props;
  setAddonSettings(config, {
    ...settings.value,
    englishNames: { ...settings.value.englishNames, ...names },
  });
}

function changed(key: "appLanguage" | "autoGameLanguage") {
  const before = originalOf(props.config);
  return !!before && getAddonSettings(before)[key] !== settings.value[key];
}

const valueOf = (event: Event) => (event.target as HTMLSelectElement).value;

function setApp(event: Event) {
  const language = valueOf(event) as AppLanguage;

  for (const config of [props.config, AppConfig()]) {
    setAddonSettings(config, {
      ...getAddonSettings(config),
      appLanguage: language,
    });
  }
}

function setGame(event: Event) {
  const { config } = props;
  const chosen = valueOf(event) as GameLanguage | "";
  setAddonSettings(config, { ...settings.value, autoGameLanguage: !chosen });

  if (!chosen && files.value) {
    setNames(files.value.englishNames);
  }

  const language = chosen || found.value;

  if (!language) {
    return;
  }

  config.language = language;

  if (language !== "cmn-Hant") {
    config.realm = "pc-ggg";
  }
}
</script>

<style scoped>
.ext-lang {
  display: grid;
  gap: var(--ext-space-3);
  margin-bottom: var(--ext-space-4);
}
.ext-lang__names {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2) var(--ext-space-4);
  max-width: 32rem;
  margin: 0;
  padding: 0;
  border: 0;
}
.ext-lang__names legend {
  margin-bottom: var(--ext-space-1);
  padding: 0;
  color: var(--ext-ink);
}
.ext-lang__names small {
  flex-basis: 100%;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
</style>
