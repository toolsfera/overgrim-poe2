import { reactive as deepReactive, shallowRef, toRaw, watch } from "vue";
import isDeepEqual from "fast-deep-equal";
import { Host } from "@/web/background/IPC";
import { HostConfig, ShortcutAction } from "@ipc/types";
import type * as widget from "./overlay/widgets";
import type { StashSearchWidget } from "./stash-search/widget";
import type { ItemCheckWidget } from "./item-check/widget";
import type { ItemSearchWidget } from "./item-search/widget";
import { registry as widgetRegistry } from "./overlay/widget-registry.js";
import { LibraryWidget } from "./library/widget";
// [ext] atalhos das buscas do jogo salvas e da busca geral do addon
import { gameSearchShortcuts } from "@/ext/adapters/host/game-search-hotkeys";
import { lookupShortcuts } from "@/ext/adapters/host/lookup-hotkey";
import { priceOnlyShortcuts } from "@/ext/adapters/host/price-only-hotkey";
import { craftLogShortcuts } from "@/ext/adapters/host/craft-log-hotkey";
import { withCraftLogWindow } from "@/ext/adapters/ee2-config/craft-log-window";
import { wornItemShortcuts } from "@/ext/adapters/host/worn-item-hotkey";
import { buildSearchShortcuts } from "@/ext/adapters/host/build-search-hotkey";
import { hideWidgetsShortcuts } from "@/ext/adapters/host/hide-widgets-hotkey";
import { xpEditShortcuts } from "@/ext/adapters/host/xp-edit-hotkey";
import { getAddonSettings } from "@/ext/adapters/ee2-config/addon-settings"; // [ext]
import { rootFontPx } from "@/ext/ui/layout/screen-scale"; // [ext]
import { appLanguage } from "@/ext/adapters/ee2-config/app-language"; // [ext]

const _config = shallowRef<Config | null>(null);
const _savedConfig = shallowRef<Config | null>(null);
let _lastSentConfig: Config | null = null;

export function AppConfig(): Config;
export function AppConfig<T extends widget.Widget>(type: string): T | undefined;
export function AppConfig(type?: string) {
  if (!type) {
    return _config.value!;
  } else {
    return _config.value!.widgets.find((w) => w.wmType === type);
  }
}

export function updateConfig(updates: Config) {
  _config.value = deepReactive(JSON.parse(JSON.stringify(updates)));
  applyFontSize(); // [ext]
}

// [ext] em tela baixa, a letra encolhe para o menu e o painel caberem
function applyFontSize() {
  if (_config.value)
    document.documentElement.style.fontSize = `${rootFontPx(_config.value.fontSize)}px`;
}
watch(() => rootFontPx(1), applyFontSize);

export function getSavedConfig(): Config | null {
  return _savedConfig.value;
}

export function saveConfig(opts?: {
  isTemporary?: boolean;
  fromSettings?: boolean;
}) {
  const rawConfig = toRaw(_config.value!);
  const isOpenExclusive = (w: widget.Widget) =>
    w.wmZorder === "exclusive" && w.wmWants === "show";
  if (!opts?.fromSettings && rawConfig.widgets.some(isOpenExclusive)) return;

  // A janela pode continuar aberta nesta instância, mas não deve reabrir em outras.
  const configToSave = opts?.fromSettings
    ? {
        ...rawConfig,
        widgets: rawConfig.widgets.map((w) =>
          isOpenExclusive(w) ? { ...w, wmWants: "hide" } : w,
        ),
      }
    : rawConfig;

  if (!isDeepEqual(configToSave, _lastSentConfig)) {
    const contents = JSON.stringify(configToSave);
    _lastSentConfig = JSON.parse(contents);
    Host.sendEvent({
      name: "CLIENT->MAIN::save-config",
      payload: {
        contents,
        isTemporary: opts?.isTemporary ?? false,
      },
    });
  }
}

export function pushHostConfig() {
  Host.sendEvent({
    name: "CLIENT->MAIN::update-host-config",
    payload: getConfigForHost(),
  });
}

export async function initConfig() {
  Host.onEvent("MAIN->CLIENT::config-changed", (e) => {
    const saved = JSON.parse(e.contents) as Config;
    _savedConfig.value = saved;
    _lastSentConfig = saved;
    const keepSettingsOpen =
      Host.isSettingsWindow &&
      _config.value?.widgets.some(
        (w) => w.wmType === "settings" && w.wmWants === "show",
      );
    if (keepSettingsOpen) {
      updateConfig({
        ...saved,
        widgets: saved.widgets.map((w) =>
          w.wmType === "settings" ? { ...w, wmWants: "show" } : w,
        ),
      });
    } else {
      updateConfig(saved);
    }
  });

  const contents = await Host.getConfig();
  if (!contents) {
    updateConfig(defaultConfig());
    return;
  }

  let config: Config;
  try {
    config = JSON.parse(contents);
  } catch {
    updateConfig(defaultConfig());
    saveConfig({ isTemporary: true });
    return;

    // TODO
    // dialog.showErrorBox(
    //   'Exiled Exchange 2 - Incompatible configuration',
    //   // ----------------------
    //   'You are trying to use an older version of Exiled Exchange 2 with a newer incompatible configuration file.\n' +
    //   'You need to install the latest version to continue using it.'
    // )
  }

  _savedConfig.value = JSON.parse(contents);
  updateConfig(upgradeConfig(config));
}

export function poeWebApi() {
  const { realm, preferredTradeSite, language } = AppConfig();
  if (preferredTradeSite === "www") {
    return "www.pathofexile.com";
  }
  switch (language) {
    case "en":
      return "www.pathofexile.com";
    case "ru":
      return "ru.pathofexile.com";
    case "cmn-Hant":
      return realm === "pc-garena" ? "pathofexile.tw" : "www.pathofexile.com";
    case "ko":
      return "poe.kakaogames.com";
    case "ja":
      return "jp.pathofexile.com";
    case "de":
      return "de.pathofexile.com";
    case "es":
      return "es.pathofexile.com";
    case "pt":
      return "br.pathofexile.com";
    case "fr":
      return "fr.pathofexile.com";
    case "th":
      return "th.pathofexile.com";
  }
}

export enum TipsFrequency {
  Always = 1,
  MoreOften = 2,
  Normal = 3,
  Rarely = 4,
  VeryRarely = 5,
  Never = 6,
}

export interface Config {
  configVersion: number;
  /** [ext] Fundo do overlay já trocado do cinza claro do EE2 para preto. */
  extOverlayBackgroundBlack?: boolean;
  /** [ext] Alt + D já aplicado como tecla padrão do item check. */
  extItemCheckHotkeyDefault?: boolean;
  leagueId?: string;
  overlayKey: string;
  overlayBackground: string;
  overlayBackgroundClose: boolean;
  hideOverlayOnBlur: boolean;
  restoreClipboard: boolean;
  commands: Array<{
    text: string;
    hotkey: string | null;
    send: boolean;
  }>;
  clientLog: string | null;
  gameConfig: string | null;
  windowTitle: string;
  logKeys: boolean;
  accountName: string;
  stashScroll: boolean;
  language:
    "en" | "ru" | "cmn-Hant" | "ko" | "ja" | "de" | "es" | "pt" | "fr" | "th";
  preferredTradeSite: "default" | "www";
  realm: "pc-ggg" | "pc-garena";
  widgets: widget.Widget[];
  fontSize: number;
  showAttachNotification: boolean;
  overlayAlwaysClose: boolean;
  enableAlphas: boolean;
  alphas: Array<"library" | "beta-coe">;
  tipsFrequency: TipsFrequency;
  readClientLog: boolean; // default to false, opt-in only
}

export const defaultConfig = (): Config => ({
  configVersion: 37,
  overlayKey: "Shift + Space",
  overlayBackground: "rgba(0, 0, 0, 0.5)", // [ext] era o cinza claro "rgba(129, 139, 149, 0.15)"
  overlayBackgroundClose: true,
  overlayAlwaysClose: false,
  hideOverlayOnBlur: false,
  restoreClipboard: false,
  showAttachNotification: true,
  commands: [
    {
      text: "/hideout",
      hotkey: "F5",
      send: true,
    },
    {
      text: "/exit",
      hotkey: "F9",
      send: true,
    },
    {
      text: "@last ty",
      hotkey: null,
      send: true,
    },
    {
      text: "/invite @last",
      hotkey: null,
      send: true,
    },
    {
      text: "/tradewith @last",
      hotkey: null,
      send: true,
    },
    {
      text: "/hideout @last",
      hotkey: null,
      send: true,
    },
  ],
  clientLog: null,
  gameConfig: null,
  windowTitle: "Path of Exile 2",
  logKeys: false,
  accountName: "",
  stashScroll: true,
  language: "en",
  preferredTradeSite: "default",
  realm: "pc-ggg",
  fontSize: 16,
  widgets: widgetRegistry.widgets.reduce<widget.Widget[]>(
    (widgets, { widget }) => {
      const res: widget.Widget[] = [];
      if (widget.instances === "single") {
        // [ext] ext-crafting-bench só existe para configs antigas: não nasce em novas
        if (widget.initInstance) res.push(widget.initInstance());
      } else if (
        widget.instances === "multi" &&
        widget.defaultInstances != null
      ) {
        res.push(...widget.defaultInstances());
      }
      for (const config of res) {
        config.wmId = widgets.length + 1;
        widgets.push(config);
      }
      return widgets;
    },
    [],
  ),
  enableAlphas: false, // default to false, opt-in only
  alphas: [],
  tipsFrequency: TipsFrequency.Normal,
  readClientLog: false, // default to false, opt-in only
});

function upgradeConfig(_config: Config): Config {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const config = _config as Omit<Config, "widgets"> & {
    widgets: Array<Record<string, any>>;
  };

  if (config.configVersion < 3) {
    config.widgets.push({
      ...defaultConfig().widgets.find((w) => w.wmType === "image-strip")!,
      wmId: Math.max(0, ...config.widgets.map((_) => _.wmId)) + 1,
      wmZorder: null,
    });

    config.widgets.push({
      ...defaultConfig().widgets.find((w) => w.wmType === "delve-grid")!,
      wmId: Math.max(0, ...config.widgets.map((_) => _.wmId)) + 1,
      wmZorder: null,
    });

    config.widgets.find((w) => w.wmType === "menu")!.alwaysShow = false;

    config.configVersion = 3;
  }

  if (config.configVersion < 4) {
    config.widgets.find(
      (w) => w.wmType === "price-check",
    )!.chaosPriceThreshold = 0.05;

    const mapCheck = config.widgets.find((w) => w.wmType === "map-check")!;
    (mapCheck as any).selectedStats.forEach((e: any) => {
      e.matcher = e.matchRef;
      e.matchRef = undefined;
    });

    {
      const widgets = config.widgets.filter((w) => w.wmType === "image-strip")!;
      widgets.forEach((imgStrip: any) => {
        imgStrip.images.forEach((e: any, idx: number) => {
          e.id = idx;
        });
      });
    }

    config.configVersion = 4;
  }

  if (config.configVersion < 5) {
    config.commands.forEach((cmd) => {
      cmd.send = true;
    });

    config.configVersion = 5;
  }

  if (config.configVersion < 6) {
    config.widgets.find((w) => w.wmType === "price-check")!.showRateLimitState =
      (config as any).logLevel === "debug";
    config.widgets.find((w) => w.wmType === "price-check")!.apiLatencySeconds =
      2;

    config.configVersion = 6;
  }

  if (config.configVersion < 7) {
    const mapCheck = config.widgets.find((w) => w.wmType === "map-check")!;
    mapCheck.wmType = "item-check";
    mapCheck.maps = { selectedStats: mapCheck.selectedStats };
    mapCheck.selectedStats = undefined;
    (config as any).itemCheckKey = (config as any).mapCheckKey || null;
    (config as any).mapCheckKey = undefined;

    config.configVersion = 7;
  }

  if (config.configVersion < 8) {
    const itemCheck = config.widgets.find((w) => w.wmType === "item-check")!;
    (itemCheck as ItemCheckWidget).maps.showNewStats = false;
    itemCheck.maps.selectedStats = (
      itemCheck as ItemCheckWidget
    ).maps.selectedStats.map((entry) => ({
      matcher: entry.matcher,
      decision: (entry as any).valueDanger
        ? "danger"
        : (entry as any).valueWarning
          ? "warning"
          : (entry as any).valueDesirable
            ? "desirable"
            : "seen",
    }));

    config.configVersion = 8;
  }

  if (config.configVersion < 9) {
    config.widgets.find((w) => w.wmType === "price-check")!.collapseListings =
      "api";

    config.widgets.find((w) => w.wmType === "price-check")!.smartInitialSearch =
      true;
    config.widgets.find(
      (w) => w.wmType === "price-check",
    )!.lockedInitialSearch = true;

    config.widgets.find(
      (w) => w.wmType === "price-check",
    )!.activateStockFilter = false;

    config.configVersion = 9;
  }

  if (config.configVersion < 10) {
    config.widgets.push({
      ...defaultConfig().widgets.find((w) => w.wmType === "settings")!,
      wmId: Math.max(0, ...config.widgets.map((_) => _.wmId)) + 1,
    });

    const priceCheck = config.widgets.find((w) => w.wmType === "price-check")!;
    priceCheck.hotkey = (config as any).priceCheckKey;
    priceCheck.hotkeyHold = (config as any).priceCheckKeyHold;
    priceCheck.hotkeyLocked = (config as any).priceCheckLocked;
    priceCheck.showSeller = (config as any).showSeller;
    priceCheck.searchStatRange = (config as any).searchStatRange;
    priceCheck.showCursor = (config as any).priceCheckShowCursor;

    if (priceCheck.chaosPriceThreshold === 0.05) {
      priceCheck.chaosPriceThreshold = 0;
    }

    config.configVersion = 10;
  }

  if (config.configVersion < 11) {
    config.widgets.find(
      (w) => w.wmType === "price-check",
    )!.requestPricePrediction = false;

    config.configVersion = 11;
  }

  if (config.configVersion < 12) {
    const afterSettings = config.widgets.findIndex(
      (w) => w.wmType === "settings",
    );
    config.widgets.splice(afterSettings + 1, 0, {
      ...defaultConfig().widgets.find((w) => w.wmType === "item-search")!,
      wmWants: "show",
      wmId: Math.max(0, ...config.widgets.map((_) => _.wmId)) + 1,
    });

    config.realm = "pc-ggg";
    if (config.language === ("zh_TW" as string)) {
      config.language = "cmn-Hant";
    }

    config.configVersion = 12;
  }

  if (config.configVersion < 13) {
    config.showAttachNotification = true;

    config.configVersion = 13;
  }

  if (config.configVersion < 14) {
    const imgWidgets = config.widgets.filter(
      (w) => w.wmType === "image-strip",
    ) as widget.ImageStripWidget[];
    imgWidgets.forEach((imgStrip) => {
      imgStrip.images.forEach((e) => {
        e.url = e.url.startsWith("app-file://")
          ? e.url.slice("app-file://".length)
          : e.url;
      });
    });

    const itemCheck = config.widgets.find(
      (w) => w.wmType === "item-check",
    ) as ItemCheckWidget;
    itemCheck.wikiKey = (config as any).wikiKey;
    itemCheck.poedbKey = null;
    itemCheck.craftOfExileKey = (config as any).craftOfExileKey;
    itemCheck.stashSearchKey = null;

    config.configVersion = 14;
  }

  if (config.configVersion < 15) {
    const priceCheck = config.widgets.find(
      (w) => w.wmType === "price-check",
    ) as widget.PriceCheckWidget;
    priceCheck.builtinBrowser = false;

    const itemSearch = config.widgets.find(
      (w) => w.wmType === "item-search",
    ) as ItemSearchWidget;
    itemSearch.ocrGemsKey = null;

    const itemCheck = config.widgets.find(
      (w) => w.wmType === "item-check",
    ) as ItemCheckWidget;
    itemCheck.maps.profile = 1;
    for (const stat of itemCheck.maps.selectedStats) {
      const p1decision =
        stat.decision === "danger"
          ? "d"
          : stat.decision === "warning"
            ? "w"
            : stat.decision === "desirable"
              ? "g"
              : "s";

      stat.decision = `${p1decision}--`;
    }

    config.configVersion = 15;
  }

  if (config.configVersion < 16) {
    const delve = config.widgets.find(
      (w) => w.wmType === "delve-grid",
    ) as widget.DelveGridWidget;
    delve.toggleKey = (config as any).delveGridKey;

    const itemCheck = config.widgets.find(
      (w) => w.wmType === "item-check",
    ) as ItemCheckWidget;
    itemCheck.hotkey = (config as any).itemCheckKey;

    if (itemCheck.maps.profile === undefined) {
      itemCheck.maps.profile = 1;
      itemCheck.maps.selectedStats = [];
    }

    config.configVersion = 16;
  }

  if (config.configVersion < 17) {
    // config.preferredTradeSite = config.language;
    config.configVersion = 17;
  }

  if (config.configVersion < 18) {
    config.enableAlphas = false;
    config.alphas = [];
    config.preferredTradeSite = "default";
    config.configVersion = 18;
  }

  if (config.configVersion < 19) {
    config.widgets.find((w) => w.wmType === "price-check")!.defaultAllSelected =
      false;
    config.configVersion = 19;
  }

  if (config.configVersion < 21) {
    config.widgets.find((w) => w.wmType === "price-check")!.itemHoverTooltip =
      "keybind";

    config.alphas = [];

    config.configVersion = 21;
  }

  const priceCheck = config.widgets.find(
    (w) => w.wmType === "price-check",
  ) as widget.PriceCheckWidget;
  if (priceCheck.listingType === undefined) {
    priceCheck.listingType = "securable";
  }
  if (priceCheck.defaultCurrency === undefined) {
    priceCheck.defaultCurrency = null;
  }

  for (const widget of config.widgets) {
    if (widget.wmType === "stash-search") {
      (widget as StashSearchWidget).enableHotkeys ??= true;
    }
  }

  if (config.logKeys === undefined) {
    config.logKeys = false;
  }

  if (config.configVersion < 22) {
    // NOTE: v0.7.0
    config.widgets.find(
      (w) => w.wmType === "price-check",
    )!.autoFillEmptyRuneSockets = false;

    config.tipsFrequency = TipsFrequency.Normal;

    config.configVersion = 22;
  }

  if (config.configVersion < 23) {
    for (const widget of config.widgets) {
      for (let i = 0; i < widget.wmFlags.length; ++i) {
        if (widget.wmFlags[i] === "skip-menu") {
          widget.wmFlags[i] = "menu::skip";
        }
      }
      if (widget.wmType === "settings") {
        widget.wmFlags = widget.wmFlags.filter(
          (flag: string) => !flag.startsWith("settings::"),
        );
      }
    }

    const itemSearch = config.widgets.find(
      (w) => w.wmType === "item-search",
    ) as widget.Widget;
    itemSearch.wmTitle = "{icon=fa-search}";
    const settings = config.widgets.find(
      (w) => w.wmType === "settings",
    ) as widget.Widget;
    settings.wmTitle = "{icon=fa-cog}";

    // make sure icon for settings comes first in the widget menu
    config.widgets.sort((a, b) => {
      if (a.wmType === "settings") return -1;
      if (b.wmType === "settings") return 1;
      return 0;
    });

    config.configVersion = 23;
  }
  if (config.configVersion < 24) {
    // NOTE: v0.8.0
    config.widgets.find((w) => w.wmType === "price-check")!.alwaysShowTier =
      false;

    config.configVersion = 24;
  }
  if (config.configVersion < 25) {
    // NOTE: v0.9.0 || poe0.2.0
    config.widgets.find(
      (w) => w.wmType === "price-check",
    )!.openItemEditorAbove = false;

    config.configVersion = 25;
  }

  if (config.configVersion < 26) {
    // NOTE: v0.11.0 || poe0.3.0
    // Removes item filter generator
    config.widgets = config.widgets.filter(
      (w) => w.wmType !== "filter-generator",
    );

    config.configVersion = 26;
  }
  if (config.configVersion < 27) {
    // NOTE: v0.12.4 || poe0.3.0c

    const itemCheck = config.widgets.find(
      (w) => w.wmType === "item-check",
    ) as ItemCheckWidget;
    itemCheck.samePricedKey = null;

    config.configVersion = 27;
  }
  if (config.configVersion < 28) {
    // NOTE: v0.12.7 || poe0.3.0c

    const itemCheck = config.widgets.find(
      (w) => w.wmType === "item-check",
    ) as ItemCheckWidget;
    itemCheck.samePricedType = "both";

    config.configVersion = 28;
  }
  if (config.configVersion < 29) {
    // NOTE: v0.13.0 || poe0.4.0
    const itemSearchId: number = config.widgets.find(
      (w) => w.wmType === "item-search",
    )!.wmId;
    // splicing to insert after the item-search widget, for positioning on the main overlay
    config.widgets.splice(itemSearchId, 0, {
      ...defaultConfig().widgets.find(
        (w) => w.wmType === "experience-tracker",
      )!,
      wmId: Math.max(0, ...config.widgets.map((_) => _.wmId)) + 1,
    });

    config.tipsFrequency = TipsFrequency.Never;

    const priceCheck = config.widgets.find(
      (w) => w.wmType === "price-check",
    ) as widget.PriceCheckWidget;
    priceCheck.coreCurrency = "exalted";
    priceCheck.currencyVolume = "both";

    config.readClientLog = false; // default to false, opt-in only

    config.configVersion = 29;
  }

  if (config.configVersion < 30) {
    // NOTE: v0.14.0 || poe0.4.0d
    const itemSearchId: number = config.widgets.find(
      (w) => w.wmType === "item-search",
    )!.wmId;
    // splicing to insert after the item-search widget, for positioning on the main overlay
    config.widgets.splice(itemSearchId, 0, {
      ...defaultConfig().widgets.find((w) => w.wmType === "library")!,
      wmId: Math.max(0, ...config.widgets.map((_) => _.wmId)) + 1,
    });

    config.configVersion = 30;
  }

  if (config.configVersion < 31) {
    // NOTE: v0.15.0 || poe0.4.0k
    // removed
    // const priceCheck = config.widgets.find(
    //   (w) => w.wmType === "price-check",
    // ) as widget.PriceCheckWidget;
    // priceCheck.rememberListingType = false;

    config.configVersion = 31;
  }

  if (config.configVersion < 32) {
    // NOTE: v0.15.0 || poe0.5.1
    const priceCheck = config.widgets.find(
      (w) => w.wmType === "price-check",
    ) as widget.PriceCheckWidget;
    priceCheck.initialDelay = 48;

    config.configVersion = 32;
  }

  if (config.configVersion < 33) {
    // NOTE: v0.15.6 || poe0.5.2
    const libraryWidget = config.widgets.find(
      (w) => w.wmType === "library",
    ) as LibraryWidget;
    libraryWidget.selectedProfile = "chaos";
    libraryWidget.profiles.chaos!.modOpts.generation = true;

    // why is this one higher?
    config.configVersion = 34;
  }

  if (config.configVersion < 35) {
    // NOTE: v0.16.0 || poe0.5.5
    const priceCheck = config.widgets.find(
      (w) => w.wmType === "price-check",
    ) as widget.PriceCheckWidget;
    priceCheck.savedAugments = {};

    config.hideOverlayOnBlur = false;

    config.configVersion = 35;
  }

  if (config.configVersion < 36) {
    // NOTE: v0.16.8? || poe1.0.0 (pre-release)
    const itemCheck = config.widgets.find(
      (w) => w.wmType === "item-check",
    ) as ItemCheckWidget;
    itemCheck.filterBladeKey = null;

    config.configVersion = 36;
  }

  if (config.configVersion < 37) {
    // NOTE: v0.16.8? || poe1.0.0 (pre-release)
    const itemCheck = config.widgets.find(
      (w) => w.wmType === "price-check",
    ) as widget.PriceCheckWidget;
    itemCheck.showItemCheck = false; // [ext] já estão na janela do item

    config.configVersion = 37;
  }

  // [ext] Uma vez só: o item check (janela de qualidade do item) ganha Alt + D se não
  // tiver tecla. Fora do configVersion para não colidir com migrações futuras do EE2.
  if (!config.extItemCheckHotkeyDefault) {
    const itemCheck = config.widgets.find((w) => w.wmType === "item-check") as
      ItemCheckWidget | undefined;
    if (itemCheck && !itemCheck.hotkey) itemCheck.hotkey = "Alt + D";
    config.extItemCheckHotkeyDefault = true;
  }
  // [ext] Uma vez só: quem ainda usa o cinza claro padrão do EE2 passa para o preto.
  if (!config.extOverlayBackgroundBlack) {
    if (config.overlayBackground === "rgba(129, 139, 149, 0.15)") {
      config.overlayBackground = "rgba(0, 0, 0, 0.5)";
    }
    config.extOverlayBackgroundBlack = true;
  }
  // [ext] "Antes e depois" era um widget do menu; agora é uma janela aberta pela tecla.
  config.widgets = withCraftLogWindow(config.widgets as widget.Widget[]);
  /* eslint-enable */

  return config as unknown as Config;
}

function getConfigForHost(): HostConfig {
  const actions: ShortcutAction[] = [];

  const config = AppConfig();
  const priceCheck = AppConfig("price-check") as widget.PriceCheckWidget;
  if (priceCheck.hotkey) {
    actions.push({
      shortcut: `${priceCheck.hotkeyHold} + ${priceCheck.hotkey}`,
      action: { type: "copy-item", target: "price-check", focusOverlay: false },
      keepModKeys: true,
    });
  }
  if (priceCheck.hotkeyLocked) {
    actions.push({
      shortcut: priceCheck.hotkeyLocked,
      action: { type: "copy-item", target: "price-check", focusOverlay: true },
    });
  }
  actions.push({
    shortcut: config.overlayKey,
    action: {
      type: "toggle-overlay",
      pauseGame: getAddonSettings(config).layout.pauseGame, // [ext]
    },
  });
  const itemCheck = AppConfig("item-check") as ItemCheckWidget;
  if (itemCheck.wikiKey) {
    actions.push({
      shortcut: itemCheck.wikiKey,
      action: { type: "copy-item", target: "open-wiki" },
    });
  }
  if (itemCheck.craftOfExileKey) {
    actions.push({
      shortcut: itemCheck.craftOfExileKey,
      action: { type: "copy-item", target: "open-craft-of-exile" },
    });
  }
  if (itemCheck.filterBladeKey) {
    actions.push({
      shortcut: itemCheck.filterBladeKey,
      action: { type: "copy-item", target: "open-filterblade" },
    });
  }
  if (itemCheck.poedbKey) {
    actions.push({
      shortcut: itemCheck.poedbKey,
      action: { type: "copy-item", target: "open-poedb" },
    });
  }
  if (itemCheck.stashSearchKey) {
    actions.push({
      shortcut: itemCheck.stashSearchKey,
      action: { type: "copy-item", target: "search-similar" },
    });
  }
  if (itemCheck.samePricedKey) {
    actions.push({
      shortcut: itemCheck.samePricedKey,
      action: { type: "copy-item", target: "search-same-priced" },
    });
  }
  if (itemCheck.hotkey) {
    actions.push({
      shortcut: itemCheck.hotkey,
      action: { type: "copy-item", target: "item-check", focusOverlay: true },
    });
  }
  const library = AppConfig("library") as LibraryWidget;
  if (library.logItemKey) {
    actions.push({
      shortcut: library.logItemKey,
      keepModKeys: true,
      action: { type: "copy-item", target: "log-item" },
    });
  }

  const delveGrid = AppConfig("delve-grid") as widget.DelveGridWidget;
  if (delveGrid.toggleKey) {
    actions.push({
      shortcut: delveGrid.toggleKey,
      action: { type: "trigger-event", target: "delve-grid" },
      keepModKeys: true,
    });
  }
  for (const command of config.commands) {
    if (command.hotkey) {
      actions.push({
        shortcut: command.hotkey,
        action: {
          type: "paste-in-chat",
          text: command.text,
          send: command.send,
        },
      });
    }
  }
  for (const widget of config.widgets) {
    if (widget.wmType === "stash-search") {
      const stashSearch = widget as StashSearchWidget;
      if (!stashSearch.enableHotkeys) continue;

      for (const entry of stashSearch.entries) {
        if (entry.hotkey) {
          actions.push({
            shortcut: entry.hotkey,
            action: { type: "stash-search", text: entry.text },
          });
        }
      }
    } else if (widget.wmType === "timer") {
      const stopwatch = widget as widget.StopwatchWidget;
      if (stopwatch.toggleKey) {
        actions.push({
          shortcut: stopwatch.toggleKey,
          keepModKeys: true,
          action: {
            type: "trigger-event",
            target: `stopwatch-start-stop:${widget.wmId}`,
          },
        });
      }
      if (stopwatch.resetKey) {
        actions.push({
          shortcut: stopwatch.resetKey,
          keepModKeys: true,
          action: {
            type: "trigger-event",
            target: `stopwatch-reset:${widget.wmId}`,
          },
        });
      }
    } else if (widget.wmType === "item-search") {
      const itemSearch = widget as ItemSearchWidget;
      if (itemSearch.ocrGemsKey) {
        actions.push({
          shortcut: itemSearch.ocrGemsKey,
          keepModKeys: true,
          action: { type: "ocr-text", target: "heist-gems" },
        });
      }
    }
  }

  // [ext]
  actions.push(...gameSearchShortcuts(config));
  actions.push(...lookupShortcuts(config));
  actions.push(...craftLogShortcuts(config));
  actions.push(...priceOnlyShortcuts(config));
  actions.push(...hideWidgetsShortcuts(config));
  actions.push(...xpEditShortcuts(config));
  actions.push(...wornItemShortcuts(config));
  actions.push(...buildSearchShortcuts(config));

  return {
    shortcuts: actions,
    restoreClipboard: config.restoreClipboard,
    clientLog: config.clientLog,
    gameConfig: config.gameConfig,
    stashScroll: config.stashScroll,
    overlayKey: config.overlayKey,
    logKeys: config.logKeys,
    windowTitle: config.windowTitle,
    language: config.language,
    appLanguage: appLanguage(config), // [ext]
    readClientLog: config.readClientLog,
    libraryAlpha: config.enableAlphas && config.alphas.includes("library"),
    libraryOutputPath: library.libraryOutputPath,
    initialDelay: priceCheck.initialDelay,
    hideOverlayOnBlur: config.hideOverlayOnBlur,
    autoUpdate: getAddonSettings(config).autoUpdate, // [ext]
    startWithWindows: getAddonSettings(config).startWithWindows, // [ext]
  };
}
