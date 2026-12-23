import { createApp } from "vue";
// O EE2 tem um ciclo Config → widget-registry → … → help/tips → Config;
// entrar pelo tips (como o App.vue faz indiretamente) deixa o enum pronto a tempo.
import "@/web/help/tips";
import * as I18n from "@/web/i18n";
import { defaultConfig, updateConfig } from "@/web/Config";
import * as Data from "@/assets/data";
import "@/ext/ui/theme/index.css";
import DevBench from "./DevBench.vue";

/**
 * Bancada para ver os componentes do addon sem o jogo e sem o processo main:
 * cola-se o texto de um item (Ctrl+C no jogo) e o componente renderiza.
 */
(async function () {
  // Sem o processo main não há config salva: usa a padrão do EE2.
  updateConfig(defaultConfig());
  const i18nPlugin = await I18n.init("en");
  await Data.init("en");
  createApp(DevBench).use(i18nPlugin).mount("#app");
})();
