import { afterEach, describe, expect, it, vi } from "vitest";
import { AppConfig, type Config } from "@/web/Config";
import { appLanguage } from "../../adapters/ee2-config/app-language";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { followGameLanguage } from "../../adapters/host/game-language";
import type { AppLanguage } from "../../core/settings/addon-settings";
import { gameLocale, gameName } from "../game-names";
import { localize } from "../i18n";

const state = vi.hoisted(() => ({ config: null as unknown }));
vi.mock("@/web/Config", () => ({
  AppConfig: () => state.config,
  getSavedConfig: () => null,
  saveConfig: vi.fn(),
}));

type Game = Config["language"];

function use(app: AppLanguage | null, game: Game, auto = true) {
  const config = { language: game } as Config;
  setAddonSettings(config, {
    ...getAddonSettings(config),
    appLanguage: app,
    autoGameLanguage: auto,
  });
  state.config = config;
}

const boss = { en: "The Arbiter of Ash", pt: "O Árbitro das Cinzas" };
const hint = { en: "Dodge the flames", pt: "Desvie das chamas" };
afterEach(() => vi.unstubAllGlobals());

describe("idioma do addon e do jogo", () => {
  it.each([
    ["pt", "pt", boss.pt, hint.pt],
    ["pt", "en", boss.en, hint.pt],
    ["en", "pt", boss.pt, hint.en],
    ["pt", "de", boss.en, hint.pt],
  ] as const)(
    "addon %s, jogo %s: nome como no jogo, explicação no do addon",
    (app, game, name, text) => {
      use(app, game);
      expect(gameName(boss)).toBe(name);
      expect(localize(hint, appLanguage(AppConfig()))).toBe(text);
    },
  );

  it("sem escolha, vale o do Windows; quem já usava em português continua", () => {
    vi.stubGlobal("navigator", { language: "en-US" });
    use(null, "de");
    expect(appLanguage(AppConfig())).toBe("en");
    use(null, "pt");
    expect(appLanguage(AppConfig())).toBe("pt");
    vi.stubGlobal("navigator", { language: "pt-BR" });
    use(null, "en");
    expect(appLanguage(AppConfig())).toBe("pt");
    expect(gameLocale()).toBe("en");
  });

  it("no automático segue o jogo; escolhido à mão, não", async () => {
    const answer = async () => Response.json({ language: "en" });
    vi.stubGlobal("fetch", vi.fn(answer));
    use("pt", "pt");
    await followGameLanguage();
    expect(AppConfig().language).toBe("en");
    use("pt", "ru", false);
    await followGameLanguage();
    expect(AppConfig().language).toBe("ru");
  });

  it("sem o arquivo do jogo, ou com o app fora do ar, nada muda", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("x"))),
    );
    use("pt", "pt");
    await followGameLanguage();
    expect(AppConfig().language).toBe("pt");
  });
});
