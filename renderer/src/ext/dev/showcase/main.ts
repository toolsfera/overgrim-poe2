import { createApp } from "vue";
// Mesmo ciclo de imports do EE2 tratado em ../main.ts.
import "@/web/help/tips";
import * as I18n from "@/web/i18n";
import { AppConfig, defaultConfig, updateConfig } from "@/web/Config";
import * as Data from "@/assets/data";
import "@/ext/ui/theme/index.css";
import { installInputDebounce } from "@/ext/ui/input-debounce";
import { installSkinWatcher } from "@/ext/ui/theme/use-skin";
import {
  getAddonSettings,
  setAddonSettings,
} from "@/ext/adapters/ee2-config/addon-settings";
import { SKIN_IDS } from "@ipc/ext/skins";
import Showcase from "./Showcase.vue";

/**
 * Vitrine: cenas 1920×1080 com os componentes reais do addon posicionados como
 * ficariam sobre o jogo. O fundo (print do jogo) não fica no repo: quem captura
 * injeta a imagem em `--showcase-bg` (ver capture.mjs).
 */
(async function () {
  const params = new URLSearchParams(location.search);
  const lang = params.get("lang") === "pt" ? "pt" : "en";
  updateConfig(defaultConfig());
  const i18nPlugin = await I18n.init(lang);
  const scene = params.get("scene") ?? "waystone";
  // Os itens de exemplo são texto do cliente em inglês; os guias (ranking,
  // essências, presságios) mostram os textos como num cliente do jogo no idioma escolhido.
  const localized = [
    "ranking",
    "essences",
    "omens",
    "augments",
    "game-search",
    "mods",
    "bases",
    "gems",
    "campaign",
    "lookup",
  ].some((text) => scene.startsWith(text));
  await Data.init(localized ? lang : "en");
  const skin = SKIN_IDS.find((id) => id === params.get("skin"));
  // `&compact` mostra as janelas do item no modo compacto.
  const settings = getAddonSettings(AppConfig());
  settings.priceCheck.compact = params.has("compact");
  setAddonSettings(AppConfig(), settings);
  const { appearance } = settings;
  installSkinWatcher(() => ({ ...appearance, skin: skin ?? appearance.skin }));
  installInputDebounce();
  createApp(Showcase, { scene }).use(i18nPlugin).mount("#app");
})();
