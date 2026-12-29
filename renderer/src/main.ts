import { createApp, watch } from "vue";
import App from "./web/App.vue";
import * as I18n from "./web/i18n";
import * as Data from "./assets/data";
import { initConfig, AppConfig } from "./web/Config";
import { Host } from "./web/background/IPC";
import UnsavedDot from "./ext/ui/settings/unsaved/UnsavedDot.vue"; // [ext]
import { getAddonSettings } from "./ext/adapters/ee2-config/addon-settings"; // [ext]
import { installSkinWatcher } from "./ext/ui/theme/use-skin"; // [ext]
import { appLanguage } from "./ext/adapters/ee2-config/app-language"; // [ext]
import {
  followGameLanguage,
  keepFollowingGame,
} from "./ext/adapters/host/game-language"; // [ext]
import { setEnglishNames } from "./ext/adapters/ee2-data/shown-names"; // [ext]
import { installEe2Icons } from "./ext/ui/icons/ee2-icons"; // [ext]
import { installErrorLog } from "./ext/adapters/host/feedback-client"; // [ext]
(async function () {
  await initConfig();
  await followGameLanguage(); // [ext]
  installSkinWatcher(() => getAddonSettings(AppConfig()).appearance); // [ext]
  installEe2Icons(); // [ext] os ícones de fonte do EE2 viram glifos nossos
  // [ext] o idioma dos textos é o do addon; o dos itens, o do jogo
  const i18nPlugin = await I18n.init(appLanguage(AppConfig()));
  const englishNames = () => getAddonSettings(AppConfig()).englishNames; // [ext]
  setEnglishNames(englishNames()); // [ext]
  await Data.init(AppConfig().language);
  await Host.init();
  if (!Host.isSettingsWindow) keepFollowingGame(); // [ext]

  watch(
    () => appLanguage(AppConfig()), // [ext]
    (language) => I18n.loadLang(language),
  );
  // [ext] Os itens ficam em módulos, fora do estado das telas: outro idioma do jogo pede tela nova.
  watch(
    // Uma fonte por valor: uma lista nova a cada leitura contaria como mudança.
    [() => AppConfig().language, () => JSON.stringify(englishNames())] as const,
    ([language]) => {
      setEnglishNames(englishNames());
      // Na janela própria a pessoa está nas configurações: nada ali mostra item.
      if (Host.isSettingsWindow) return Data.loadForLang(language);
      // Dá tempo de a configuração chegar ao processo principal.
      setTimeout(() => location.reload(), 500);
    },
  );

  const app = createApp(App);
  installErrorLog(app); // [ext] erro da tela também vai para o log
  app.use(i18nPlugin);
  // [ext] pontinho de "alterado e não salvo" nas páginas de configurações
  app.component("UnsavedDot", UnsavedDot);
  app.mount("#app");
  if (import.meta.env.DEV) {
    app.config.performance = true;
    console.error("DEV MODE");
    // [ext] inspetor de classes e medidas, no canto de baixo
    const { installInspector } = await import("./ext/dev/inspector/inspector");
    installInspector();
  }
})().catch((err: unknown) => {
  console.error("[boot] failed to mount app", err);
});
