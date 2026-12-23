import { afterEach, describe, expect, it } from "vitest";
import { reactive } from "vue";
import type { Config } from "@/web/Config";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import {
  addonHotkeys,
  itemWindowHotkeys,
  savedSearchHotkeys,
} from "./addon-hotkeys";
import {
  hasUnsavedChanges,
  isModelDirty,
  startTracking,
  stopTracking,
} from "./unsaved/unsaved-store";

function open() {
  const config = reactive({
    widgets: [],
    ext: {
      lookup: { hotkey: "Alt + F" },
      gameSearch: { saved: [{ name: "Mapas", text: "15", hotkey: "F3" }] },
    },
  }) as unknown as Config;
  startTracking(config);
  return config;
}

afterEach(() => stopTracking());

describe("atalhos do addon na página de teclas", () => {
  it("grava só a tecla mudada e marca o campo até ela voltar", () => {
    const config = open();
    const lookup = addonHotkeys(config).find(
      (entry) => entry.translationKey === "ext.lookup.name",
    )!;
    const { craft: craftLog } = itemWindowHotkeys(config);
    expect(lookup.config.value).toBe("Alt + F");
    expect(craftLog.config.value).toBe("Alt + R");
    expect(hasUnsavedChanges.value).toBe(false);

    craftLog.config.value = "Alt + X";
    expect(getAddonSettings(config).craftLog.hotkey).toBe("Alt + X");
    expect(getAddonSettings(config).lookup.hotkey).toBe("Alt + F");
    expect(isModelDirty(craftLog.config)).toBe(true);
    expect(isModelDirty(lookup.config)).toBe(false);

    craftLog.config.value = "Alt + R";
    expect(isModelDirty(craftLog.config)).toBe(false);
    expect(hasUnsavedChanges.value).toBe(false);
  });

  it("lista cada busca salva com o nome e a tecla dela", () => {
    const config = open();
    const [maps] = savedSearchHotkeys(config);
    expect(maps.label).toBe("Mapas");
    maps.config.value = "F4";
    expect(getAddonSettings(config).gameSearch.saved[0]).toMatchObject({
      name: "Mapas",
      text: "15",
      hotkey: "F4",
    });
    expect(isModelDirty(maps.config)).toBe(true);
  });
});
