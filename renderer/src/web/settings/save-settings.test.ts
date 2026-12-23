import { afterEach, expect, it, vi } from "vitest";
import { AppConfig, getSavedConfig, initConfig, saveConfig } from "@/web/Config";
import {
  getAddonSettings,
  setAddonSettings,
} from "@/ext/adapters/ee2-config/addon-settings";

vi.unmock("@/web/Config");
vi.mock("@/web/overlay/widget-registry.js", () => ({ registry: { widgets: [] } }));

const host = vi.hoisted(() => ({
  isSettingsWindow: true,
  getConfig: vi.fn(async () => null),
  onEvent:
    vi.fn<(event: string, callback: (data: { contents: string }) => void) => void>(),
  sendEvent:
    vi.fn<(event: { name: string; payload: { contents: string } }) => void>(),
}));
vi.mock("@/web/background/IPC", () => ({ Host: host }));

afterEach(() => vi.unstubAllGlobals());

it("persists an explicit settings save and keeps the standalone window open", async () => {
  vi.stubGlobal("document", { documentElement: { style: {} } });
  await initConfig();
  AppConfig().widgets.push({
    wmId: 1,
    wmType: "settings",
    wmTitle: "",
    wmWants: "show",
    wmZorder: "exclusive",
    wmFlags: [],
  });
  const addon = getAddonSettings(AppConfig());
  addon.ai.enabled = true;
  setAddonSettings(AppConfig(), addon);

  saveConfig();
  expect(host.sendEvent).not.toHaveBeenCalled();

  saveConfig({ fromSettings: true });
  expect(host.sendEvent).toHaveBeenCalledOnce();
  const [{ name, payload }] = host.sendEvent.mock.calls[0];
  expect(name).toBe("CLIENT->MAIN::save-config");
  const snapshot = JSON.parse(payload.contents);
  expect(getAddonSettings(snapshot).ai.enabled).toBe(true);
  expect(snapshot.widgets[0].wmWants).toBe("hide");
  expect(getAddonSettings(getSavedConfig()).ai.enabled).toBe(false);

  const [event, acknowledge] = host.onEvent.mock.calls[0];
  expect(event).toBe("MAIN->CLIENT::config-changed");
  acknowledge(payload);
  expect(getAddonSettings(getSavedConfig()).ai.enabled).toBe(true);
  expect(AppConfig("settings")?.wmWants).toBe("show");
});
