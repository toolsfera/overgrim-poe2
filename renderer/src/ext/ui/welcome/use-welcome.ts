import { computed, onMounted, ref } from "vue";
import type { GameFilesResponse, GameLanguage } from "@ipc/ext/game-language";
import {
  AppConfig,
  pushHostConfig,
  saveConfig,
} from "../../adapters/ee2/config";
import { useLeagues } from "../../adapters/ee2/leagues";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { appLanguage } from "../../adapters/ee2-config/app-language";
import { fetchGameFiles } from "../../adapters/host/game-language";
import type { AppLanguage } from "../../core/settings/addon-settings";

/** As escolhas das boas-vindas. O idioma do addon muda na hora; o resto espera o `save`. */
export function useWelcome() {
  const leagues = useLeagues();
  const files = ref<Pick<GameFilesResponse, "language" | "logFound">>({
    language: null,
    logFound: false,
  });
  const app = computed(() => appLanguage(AppConfig()));
  const game = ref(AppConfig().language as GameLanguage);
  const readLog = ref(true);
  const logPath = ref(AppConfig().clientLog ?? "");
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

  function save() {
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
  }

  return { files, app, game, readLog, logPath, leagues, setApp, save };
}
