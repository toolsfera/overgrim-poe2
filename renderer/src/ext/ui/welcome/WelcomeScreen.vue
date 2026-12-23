<template>
  <div class="ext-theme ext-welcome">
    <main>
      <template v-if="step === 1">
        <img class="ext-welcome__mark" :src="MARK" alt="" />
        <header>
          <h1>{{ t("welcome.language.title") }}</h1>
          <p>{{ t("welcome.language.other") }}</p>
        </header>
        <section>
          <div>
            <h2>{{ t("welcome.language.app") }}</h2>
            <p>{{ t("welcome.language.app_hint") }}</p>
          </div>
          <div class="ext-welcome__row">
            <button
              v-for="code in APP_LANGUAGES"
              :key="code"
              type="button"
              class="ext-piece ext-welcome__choice"
              :aria-pressed="app === code"
              @click="setApp(code)"
            >
              <b>{{ GAME_LANGUAGES[code] }}</b>
            </button>
          </div>
        </section>
        <section>
          <div>
            <h2>{{ t("welcome.language.game") }}</h2>
            <p>
              {{
                t(
                  `welcome.language.game_${files.language ? "found" : "missing"}`,
                )
              }}
            </p>
          </div>
          <div class="ext-welcome__row">
            <button
              v-for="(name, code) in GAME_LANGUAGES"
              :key="code"
              type="button"
              class="ext-chip"
              :aria-pressed="game === code"
              @click="game = code"
            >
              {{ name }}
            </button>
          </div>
        </section>
      </template>

      <template v-else-if="step === 2">
        <header>
          <h1>{{ t("welcome.setup.title") }}</h1>
        </header>
        <section>
          <div>
            <h2>{{ t("welcome.setup.league") }}</h2>
            <p>{{ t("welcome.setup.league_hint") }}</p>
          </div>
          <div v-if="leagues.list.value.length" class="ext-welcome__row">
            <button
              v-for="league in leagues.list.value"
              :key="league.id"
              type="button"
              class="ext-chip"
              :aria-pressed="leagues.selectedId.value === league.id"
              @click="leagues.selectedId.value = league.id"
            >
              {{ league.text }}
            </button>
          </div>
          <div v-else-if="leagues.error.value" class="ext-welcome__row">
            <ExtNote tone="warn" :text="t('welcome.setup.league_error')" />
            <ExtButton
              icon="refresh"
              :label="t('welcome.setup.retry')"
              @click="leagues.load()"
            />
          </div>
          <ExtIcon v-else name="spinner" spin />
        </section>
        <section>
          <div>
            <h2>{{ t("welcome.setup.log") }}</h2>
            <p>{{ t("welcome.setup.log_hint") }}</p>
          </div>
          <ul>
            <li v-for="[gain, art] in GAINS" :key="gain">
              <img :src="widgetImage(art)" alt="" />
              {{ t(`welcome.setup.${gain}`) }}
            </li>
          </ul>
          <div class="ext-welcome__row">
            <button
              type="button"
              class="ext-piece ext-welcome__choice"
              :aria-pressed="readLog"
              @click="readLog = true"
            >
              <b>{{ t("welcome.setup.yes") }}</b>
              <span v-if="files.logFound">{{ t("welcome.setup.found") }}</span>
            </button>
            <button
              type="button"
              class="ext-piece ext-welcome__choice"
              :aria-pressed="!readLog"
              @click="readLog = false"
            >
              <b>{{ t("welcome.setup.no") }}</b>
              <span>{{ t("welcome.setup.no_hint") }}</span>
            </button>
          </div>
          <ExtField
            v-if="readLog && !files.logFound"
            :label="t('welcome.setup.missing')"
          >
            <ExtInput
              v-model.trim="logPath"
              placeholder="C:\...\Path of Exile 2\logs\Client.txt"
            />
          </ExtField>
        </section>
      </template>

      <template v-else>
        <img class="ext-welcome__mark" :src="MARK" alt="" />
        <header>
          <h1>{{ t("welcome.ready.title") }}</h1>
        </header>
        <section class="ext-welcome__key">
          <kbd>{{ overlayKey }}</kbd>
          <span>{{ t("welcome.ready.overlay") }}</span>
        </section>
        <section class="ext-welcome__key">
          <kbd>{{ priceKey() }}</kbd>
          <span>{{ t("welcome.ready.price") }}</span>
        </section>
        <p>{{ t("welcome.ready.tray") }}</p>
      </template>
    </main>

    <footer>
      <span
        class="ext-welcome__steps"
        role="img"
        :aria-label="t('welcome.step', [step])"
      >
        <i v-for="i in 3" :key="i" :data-on="i <= step || undefined" />
      </span>
      <ExtButton v-if="step > 1" :label="t('welcome.back')" @click="step--" />
      <ExtButton
        v-if="step === 3"
        icon="settings"
        :label="t('welcome.hotkeys')"
        @click="finish(true)"
      />
      <ExtButton
        variant="primary"
        :label="t(step === 3 ? 'welcome.finish' : 'welcome.next')"
        @click="step === 3 ? finish(false) : step++"
      />
    </footer>
  </div>
</template>

<script lang="ts">
export default { name: "ExtWelcomeScreen" };
</script>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { AppConfig, pushHostConfig, saveConfig } from "@/web/Config";
import { useLeagues } from "@/web/background/Leagues";
import {
  GAME_LANGUAGES,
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
import { ExtButton, ExtField, ExtIcon, ExtInput, ExtNote } from "../components";
import { widgetImage } from "../dock/widget-icons";
import { useExtI18n } from "../i18n";
import { priceKey } from "../tour/price-key";

/**
 * A primeira coisa que aparece numa instalação nova: idiomas, liga e log, e as duas teclas. O
 * idioma do addon muda na hora; o resto é gravado junto, no fim.
 */
const emit = defineEmits<{ (e: "done", toHotkeys: boolean): void }>();
const { t } = useExtI18n();

const MARK = `${import.meta.env.BASE_URL}images/ext/app-icon.webp`;
const APP_LANGUAGES = ["pt", "en"] as const;
const GAINS = [
  ["gain_campaign", "ext-campaign-now"],
  ["gain_xp", "experience-tracker"],
  ["gain_build", "ext-build-checker"],
] as const;

const step = ref(1);
const files = ref<GameFilesResponse>({ language: null, logFound: false });
const app = computed(() => appLanguage(AppConfig()));
const game = ref(AppConfig().language as GameLanguage);
const readLog = ref(true);
const logPath = ref(AppConfig().clientLog ?? "");
const overlayKey = AppConfig().overlayKey;
const leagues = useLeagues();

onMounted(async () => {
  if (!leagues.list.value.length) leagues.load().catch(() => undefined);
  const found = await fetchGameFiles();
  if (!found) return;
  files.value = found;
  if (found.language) game.value = found.language;
});

function change(patch: Partial<ReturnType<typeof getAddonSettings>>) {
  const config = AppConfig();
  setAddonSettings(config, { ...getAddonSettings(config), ...patch });
}
function setApp(language: AppLanguage) {
  change({ appLanguage: language });
}

function finish(toHotkeys: boolean) {
  const config = AppConfig();
  change({
    appLanguage: app.value,
    autoGameLanguage: game.value === files.value.language,
    welcomeSeen: true,
    firstSteps: true,
  });
  config.readClientLog = readLog.value;
  if (readLog.value && logPath.value) config.clientLog = logPath.value;
  if (config.language !== game.value) {
    config.language = game.value;
    if (game.value !== "cmn-Hant") config.realm = "pc-ggg";
  }
  saveConfig({ fromSettings: true });
  pushHostConfig();
  emit("done", toHotkeys);
}
</script>

<style scoped>
.ext-welcome {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
  font-size: 1rem;
}
.ext-welcome main {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  gap: var(--ext-space-4);
  box-sizing: border-box;
  min-height: 0;
  padding: var(--ext-space-4) 3rem;
  overflow-y: auto;
}
/* Centraliza quando sobra altura, sem cortar o começo quando falta. */
.ext-welcome main::before,
.ext-welcome main::after {
  margin: auto;
  content: "";
}
.ext-welcome__mark {
  width: 4.5rem;
  height: 4.5rem;
}
.ext-welcome header {
  text-align: center;
}
.ext-welcome h1 {
  margin: 0;
  color: var(--ext-gold);
  font: normal 1.75rem var(--ext-font-display);
}
.ext-welcome h2 {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-title) var(--ext-font-display);
}
.ext-welcome p {
  margin: 0;
  color: var(--ext-muted);
  line-height: 1.5;
}
.ext-welcome section {
  display: grid;
  gap: var(--ext-space-3);
  box-sizing: border-box;
  width: 100%;
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-welcome__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-welcome__choice {
  display: grid;
  flex: 1;
  gap: var(--ext-space-1);
  justify-items: start;
  padding: var(--ext-space-3) var(--ext-space-4);
  background: var(--ext-panel);
  font-size: 1rem;
  text-align: start;
}
.ext-welcome__choice[aria-pressed="true"] {
  background: var(--ext-selected);
}
.ext-welcome__choice b {
  font-weight: 600;
}
.ext-welcome__choice span {
  color: var(--ext-muted);
}
.ext-welcome ul {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--ext-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-welcome li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  line-height: 1.4;
}
.ext-welcome li > img {
  width: 2.5rem;
  height: 2.5rem;
}
.ext-welcome .ext-welcome__key {
  grid-template-columns: 13rem 1fr;
  align-items: center;
}
.ext-welcome kbd {
  padding: var(--ext-space-2) var(--ext-space-3);
  border: 1px solid var(--ext-field-line);
  border-radius: var(--ext-radius);
  background: var(--ext-field);
  color: var(--ext-gold);
  font: 1.25rem var(--ext-font-body);
  text-align: center;
}
.ext-welcome footer {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-space-3) var(--ext-space-4);
  border-top: 1px solid var(--ext-line);
  background: var(--ext-well);
}
.ext-welcome__steps {
  display: flex;
  gap: var(--ext-space-2);
  margin-right: auto;
}
.ext-welcome__steps i {
  width: 1.75rem;
  height: 0.25rem;
  background: var(--ext-line);
}
.ext-welcome__steps i[data-on] {
  background: var(--ext-gold);
}
</style>
