<template>
  <section class="ext-theme ext-wrong" role="alert">
    <h3>{{ t("language.wrong.title") }}</h3>
    <p>
      {{ t("language.wrong.text", { game: name(language), now: name(now) }) }}
    </p>
    <AppButton
      variant="cta"
      icon="refresh"
      :label="t('language.wrong.use', [name(language)])"
      @click="use"
    />
  </section>
</template>

<script lang="ts">
export default { name: "ExtWrongLanguage" };
</script>

<script setup lang="ts">
import { AppConfig, saveConfig } from "../../adapters/ee2/config";
import { GAME_LANGUAGES, type GameLanguage } from "@ipc/ext/game-language";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { AppButton } from "../components";
import { useExtI18n } from "../i18n";

/** O item copiado diz o idioma do jogo com certeza: um clique e o addon passa a ler nele. */
const props = defineProps<{ language: GameLanguage }>();
const { t } = useExtI18n();

const now = AppConfig().language as GameLanguage;
const name = (language: GameLanguage) => GAME_LANGUAGES[language];

function use() {
  const config = AppConfig();
  // O arquivo do jogo dizia outro: não deixa ele trocar de volta.
  setAddonSettings(config, {
    ...getAddonSettings(config),
    autoGameLanguage: false,
  });
  config.language = props.language;

  if (props.language !== "cmn-Hant") {
    config.realm = "pc-ggg";
  }

  saveConfig({ fromSettings: true });
}
</script>

<style scoped>
.ext-wrong {
  display: grid;
  gap: var(--ext-space-3);
  justify-items: start;
  margin: var(--ext-space-4);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-wrong h3 {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-wrong p {
  margin: 0;
}
</style>
