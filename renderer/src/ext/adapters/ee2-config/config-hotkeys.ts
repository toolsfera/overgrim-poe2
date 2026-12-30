import type { Config } from "@/web/Config";
import type { PriceCheckWidget } from "@/web/overlay/widgets";
import { getAddonSettings } from "./addon-settings";

/** Campos de atalho dos widgets do EE2: `hotkey`, `hotkeyLocked`, `wikiKey`, `toggleKey`... */
const HOTKEY_FIELD = /^hotkey(?:Locked)?$|Key$/;

type Entry = { hotkey?: string | null };

/** Todos os atalhos em uso, com repetição, no formato que vai para o processo main. */
export function configHotkeys(config: Config): string[] {
  const out: Array<string | null | undefined> = [
    config.overlayKey,
    ...config.commands.map((command) => command.hotkey),
  ];

  for (const widget of config.widgets) {
    for (const [field, value] of Object.entries(widget)) {
      if (typeof value !== "string" || !HOTKEY_FIELD.test(field)) {
        continue;
      }

      out.push(
        widget.wmType === "price-check" && field === "hotkey" && value
          ? `${(widget as PriceCheckWidget).hotkeyHold} + ${value}`
          : value,
      );
    }

    const { enableHotkeys, entries } = widget as {
      enableHotkeys?: boolean;
      entries?: Entry[];
    };

    if (enableHotkeys && Array.isArray(entries)) {
      out.push(...entries.map((entry) => entry.hotkey));
    }
  }

  const {
    lookup,
    craftLog,
    priceOnly,
    hideWidgets,
    xpEdit,
    wornItem,
    buildSearch,
    gameSearch,
  } = getAddonSettings(config);
  out.push(
    lookup.hotkey,
    craftLog.hotkey,
    priceOnly.hotkey,
    hideWidgets.hotkey,
    xpEdit.hotkey,
    wornItem.hotkey,
    buildSearch.hotkey,
  );

  if (gameSearch.hotkeysEnabled) {
    out.push(...gameSearch.saved.map((search) => search.hotkey));
  }

  return out.filter((key): key is string => !!key);
}

/** Teclas com mais de um dono: o jogo só atende uma delas. */
export function repeatedConfigHotkeys(config: Config): Set<string> {
  const seen = new Set<string>();
  const repeated = new Set<string>();

  for (const key of configHotkeys(config)) {
    if (seen.has(key)) {
      repeated.add(key);
    }

    seen.add(key);
  }

  return repeated;
}
