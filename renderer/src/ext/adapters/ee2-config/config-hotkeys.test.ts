import { describe, expect, it } from "vitest";
import type { Config } from "@/web/Config";
import { configHotkeys, repeatedConfigHotkeys } from "./config-hotkeys";

function makeConfig(ext: object): Config {
  return {
    overlayKey: "Shift + Space",
    commands: [{ text: "/hideout", hotkey: "F5", send: true }],
    widgets: [
      {
        wmType: "price-check",
        hotkey: "D",
        hotkeyHold: "Ctrl",
        hotkeyLocked: "Ctrl + Alt + D",
      },
      { wmType: "item-check", hotkey: "Ctrl + E", wikiKey: null },
      {
        wmType: "stash-search",
        enableHotkeys: false,
        entries: [{ hotkey: "F9" }],
      },
    ],
    ext,
  } as unknown as Config;
}

describe("configHotkeys", () => {
  it("junta os atalhos do EE2 e do addon, sem os desligados", () => {
    expect(
      configHotkeys(
        makeConfig({
          lookup: { hotkey: "Alt + F" },
          craftLog: { hotkey: null },
          priceOnly: { hotkey: null },
          xpEdit: { hotkey: null },
          gameSearch: {
            hotkeysEnabled: false,
            saved: [{ name: "a", text: "a", hotkey: "F2" }],
          },
        }),
      ),
    ).toEqual([
      "Shift + Space",
      "F5",
      "Ctrl + D",
      "Ctrl + Alt + D",
      "Ctrl + E",
      "Alt + F",
    ]);
  });

  it("acha a tecla usada em dois lugares", () => {
    const config = makeConfig({
      lookup: { hotkey: "F5" },
      craftLog: { hotkey: "Ctrl + D" },
    });
    expect([...repeatedConfigHotkeys(config)].sort()).toEqual([
      "Ctrl + D",
      "F5",
    ]);
  });
});
