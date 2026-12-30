<template>
  <div class="ext-theme ext-welcome">
    <header
      class="ext-welcome__hero"
      :style="{ '--art': `var(--ext-banner-${ART[step - 1]})` }"
    >
      <img :src="MARK" alt="" />
      <div>
        <small>{{ t("welcome.step", [step]) }}</small>
        <h1>{{ t(`welcome.${STAGES[step - 1]}.title`) }}</h1>
        <p>{{ t(`welcome.${STAGES[step - 1]}.intro`) }}</p>
      </div>
    </header>

    <main ref="body">
      <template v-if="step === 1">
        <AppTopicBand
          :title="t('welcome.language.app')"
          :note="t('welcome.language.app_hint')"
        >
          <div class="ext-welcome__choices">
            <button
              v-for="code in APP_LANGUAGES"
              :key="code"
              type="button"
              class="ext-piece ext-welcome__choice"
              :aria-pressed="app === code"
              @click="setApp(code)"
            >
              <img :src="FLAGS + code + '.png'" alt="" />
              <b>{{ GAME_LANGUAGES[code] }}</b>
            </button>
          </div>
        </AppTopicBand>
        <AppTopicBand
          :title="t('welcome.language.game')"
          :note="t('welcome.language.game_hint')"
        >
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
          <p v-if="files.language" class="ext-welcome__found">
            <AppIcon name="check" /> {{ t("welcome.language.game_found") }}
          </p>
          <p v-else>{{ t("welcome.language.game_missing") }}</p>
        </AppTopicBand>
      </template>

      <template v-else-if="step === 2">
        <AppTopicBand
          :title="t('welcome.setup.league')"
          :note="t('welcome.setup.league_hint')"
        >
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
            <AppCallout tone="warn" :text="t('welcome.setup.league_error')" />
            <AppButton
              icon="refresh"
              :label="t('welcome.setup.retry')"
              @click="leagues.load()"
            />
          </div>
          <AppIcon v-else name="spinner" spin />
        </AppTopicBand>
        <AppTopicBand
          :title="t('welcome.setup.log')"
          :note="t('welcome.setup.log_hint')"
        >
          <ul class="ext-welcome__gains">
            <li v-for="[gain, art] in GAINS" :key="gain">
              <img :src="widgetImage(art)" alt="" />
              {{ t(`welcome.setup.${gain}`) }}
            </li>
          </ul>
          <div class="ext-welcome__choices">
            <button
              type="button"
              class="ext-piece ext-welcome__choice"
              :aria-pressed="readLog"
              @click="readLog = true"
            >
              <b>{{ t("welcome.setup.yes") }}</b>
              <span>{{
                t(`welcome.setup.${files.logFound ? "found" : "yes_hint"}`)
              }}</span>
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
          <AppField
            v-if="readLog && !files.logFound"
            :label="t('welcome.setup.missing')"
          >
            <AppInput
              v-model.trim="logPath"
              placeholder="C:\...\Path of Exile 2\logs\Client.txt"
            />
          </AppField>
        </AppTopicBand>
      </template>

      <template v-else>
        <section v-for="[id, key] in KEYS" :key="id" class="ext-welcome__key">
          <kbd>{{ key }}</kbd>
          <div>
            <h2>{{ t(`welcome.ready.${id}`) }}</h2>
            <p>{{ t(`welcome.ready.${id}_text`) }}</p>
          </div>
        </section>
        <p class="ext-welcome__next">{{ t("welcome.ready.next") }}</p>
      </template>
    </main>

    <footer>
      <span class="ext-welcome__steps" aria-hidden="true">
        <i v-for="i in 3" :key="i" :data-on="i <= step || undefined" />
      </span>
      <AppButton v-if="step > 1" :label="t('welcome.back')" @click="step--" />
      <AppButton
        v-if="step === 3"
        icon="settings"
        :label="t('welcome.hotkeys')"
        @click="finish(true)"
      />
      <AppButton
        variant="cta"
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
import { computed, onMounted, ref, watch } from "vue";
import {
  AppConfig,
  pushHostConfig,
  saveConfig,
} from "../../adapters/ee2/config";
import { useLeagues } from "../../adapters/ee2/leagues";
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
import {
  AppTopicBand,
  AppButton,
  AppField,
  AppIcon,
  AppInput,
  AppCallout,
} from "../components";
import { widgetImage } from "../dock/widget-icons";
import { useExtI18n } from "../i18n";
import { priceKey } from "../tour/price-key";

/**
 * A primeira coisa que aparece numa instalação nova: idiomas, liga e log, e as duas teclas. O
 * idioma do addon muda na hora; o resto é gravado junto, no fim.
 */
const emit = defineEmits<{ (event: "done", toHotkeys: boolean): void }>();
const { t } = useExtI18n();

const MARK = `${import.meta.env.BASE_URL}images/ext/app-icon.webp`;
const FLAGS = `${import.meta.env.BASE_URL}images/ext/flags/`;
const STAGES = ["language", "setup", "ready"] as const;
const ART = ["lore", "campaign", "item-quality"] as const;
const APP_LANGUAGES = ["pt", "en"] as const;
const GAINS = [
  ["gain_campaign", "ext-campaign-now"],
  ["gain_xp", "experience-tracker"],
  ["gain_build", "ext-build-checker"],
] as const;

const step = ref(1);
const files = ref<Pick<GameFilesResponse, "language" | "logFound">>({
  language: null,
  logFound: false,
});
const app = computed(() => appLanguage(AppConfig()));
const game = ref(AppConfig().language as GameLanguage);
const readLog = ref(true);
const logPath = ref(AppConfig().clientLog ?? "");
const KEYS = [
  ["price", priceKey()],
  ["overlay", AppConfig().overlayKey],
] as const;
const leagues = useLeagues();

/** Cada etapa começa do alto, mesmo que a anterior tenha sido rolada. */
const body = ref<HTMLElement | null>(null);
watch(step, () => body.value?.scrollTo(0, 0));

onMounted(async () => {
  if (!leagues.list.value.length) {
    leagues.load().catch(() => undefined);
  }

  const found = await fetchGameFiles();

  if (!found) {
    return;
  }

  files.value = found;

  if (found.language) {
    game.value = found.language;
  }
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

  if (readLog.value && logPath.value) {
    config.clientLog = logPath.value;
  }

  if (config.language !== game.value) {
    config.language = game.value;

    if (game.value !== "cmn-Hant") {
      config.realm = "pc-ggg";
    }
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
  line-height: 1.5;
}
.ext-welcome__hero {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--ext-space-5);
  box-sizing: border-box;
  min-height: 11rem;
  padding: var(--ext-space-5) 2.5rem;
  background:
    linear-gradient(90deg, var(--ext-panel) 35%, transparent 75%),
    var(--art) right center / auto 130% no-repeat,
    var(--ext-panel);
}
.ext-welcome__hero > img {
  flex: none;
  width: 5rem;
  height: 5rem;
}
.ext-welcome__hero > div {
  display: grid;
  gap: var(--ext-space-1);
  max-width: 28rem;
}
.ext-welcome__hero small {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-welcome h1 {
  margin: 0;
  color: var(--ext-gold);
  font: normal 1.875rem / 1.2 var(--ext-font-display);
}
.ext-welcome h2 {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-title) / 1.3 var(--ext-font-display);
}
.ext-welcome p {
  margin: 0;
  color: var(--ext-muted);
}
.ext-welcome main {
  display: grid;
  flex: 1;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--ext-space-4);
  box-sizing: border-box;
  min-height: 0;
  padding: var(--ext-space-5) 2.5rem;
  overflow-y: auto;
}
.ext-welcome__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-welcome__choices {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
  gap: var(--ext-space-3);
}
.ext-welcome .ext-welcome__choice {
  gap: var(--ext-space-1) var(--ext-space-3);
  justify-items: start;
  align-content: center;
  padding: var(--ext-space-3) var(--ext-space-4);
  font-size: 1rem;
  text-align: start;
}
.ext-welcome__choice:has(> img) {
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
}
.ext-welcome__choice > img {
  width: 2.25rem;
  height: 1.5rem;
  border-radius: 2px;
  object-fit: cover;
}
.ext-welcome__choice b {
  color: var(--ext-ink);
  font-weight: 600;
}
.ext-welcome__choice span {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-welcome__found .ext-icon {
  color: var(--ext-verdict-run);
}
.ext-welcome__gains {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--ext-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-welcome__gains li {
  display: grid;
  align-content: start;
  gap: var(--ext-space-2);
  line-height: 1.4;
}
.ext-welcome__gains img {
  flex: none;
  width: 2.75rem;
  height: 2.75rem;
}
.ext-welcome__key {
  display: grid;
  grid-template-columns: 11rem minmax(0, 1fr);
  align-items: center;
  gap: var(--ext-space-5);
  padding: var(--ext-pad-part);
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-welcome kbd {
  padding: var(--ext-space-3);
  border: 1px solid var(--ext-field-line);
  border-bottom-width: 3px;
  border-radius: var(--ext-radius);
  background: var(--ext-field);
  color: var(--ext-gold);
  font: 1.375rem var(--ext-font-body);
  text-align: center;
}
.ext-welcome__next {
  max-width: 40rem;
}
.ext-welcome footer {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-space-4) 2.5rem;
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
@media (max-width: 45rem) {
  .ext-welcome__hero {
    min-height: 8rem;
    background:
      linear-gradient(90deg, var(--ext-panel) 55%, transparent),
      var(--art) right center / auto 120% no-repeat,
      var(--ext-panel);
  }
  .ext-welcome__hero > img {
    width: 3.5rem;
    height: 3.5rem;
  }
  .ext-welcome h1 {
    font-size: 1.5rem;
  }
  .ext-welcome__key {
    grid-template-columns: 8rem minmax(0, 1fr);
  }
  .ext-welcome kbd {
    padding: var(--ext-space-2);
    font-size: 1.125rem;
  }
}
</style>
