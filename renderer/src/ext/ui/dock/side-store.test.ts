import { beforeEach, describe, expect, it, vi } from "vitest";
import { overlayOpenedByHotkey, UNDOCKED_FLAG } from "./dock-store";
import {
  activeSideId,
  canReside,
  focusSideWidget,
  isWidgetSided,
  resideWidget,
  sideCollapsed,
  toggleSideWidget,
} from "./side-store";

const configState = vi.hoisted(() => ({ dock: true }));
vi.mock("@/web/Config", () => ({
  AppConfig: () => ({}),
}));
vi.mock("../../adapters/ee2-config/addon-settings", () => ({
  getAddonSettings: () => ({ layout: { dock: configState.dock } }),
}));

describe("side-store", () => {
  beforeEach(() => {
    configState.dock = true;
    overlayOpenedByHotkey.value = true;
    activeSideId.value = null;
    sideCollapsed.value = false;
  });

  it("só manda widget de apoio para a coluna lateral com dock e overlay por tecla ativos", () => {
    const notepad = {
      wmType: "notepad",
      wmFlags: ["invisible-on-blur"],
      wmZorder: 1,
      wmWants: "show" as const,
    };
    const itemSearch = {
      wmType: "item-search",
      wmFlags: ["invisible-on-blur"],
      wmZorder: 1,
      wmWants: "show" as const,
    };
    const buildChecker = {
      wmType: "ext-build-checker",
      wmFlags: [],
      wmZorder: 1,
      wmWants: "show" as const,
    };

    expect(isWidgetSided(notepad)).toBe(true);
    expect(isWidgetSided(itemSearch)).toBe(true);
    expect(isWidgetSided(buildChecker)).toBe(false);

    overlayOpenedByHotkey.value = false;
    expect(isWidgetSided(notepad)).toBe(false);
    expect(isWidgetSided(itemSearch)).toBe(false);

    overlayOpenedByHotkey.value = true;
    configState.dock = false;
    expect(isWidgetSided(notepad)).toBe(false);
  });

  it("permite soltar e devolver à coluna com resideWidget", () => {
    const undocked = {
      wmType: "stash-search",
      wmFlags: ["invisible-on-blur", UNDOCKED_FLAG],
      wmZorder: 2,
      wmWants: "show" as const,
    };
    expect(isWidgetSided(undocked)).toBe(false);
    expect(canReside(undocked)).toBe(true);

    const setFlag = vi.fn();
    sideCollapsed.value = true;
    resideWidget(setFlag, 7);
    expect(setFlag).toHaveBeenCalledWith(7, UNDOCKED_FLAG, false);
    expect(sideCollapsed.value).toBe(false);
    expect(activeSideId.value).toBe(7);
  });

  it("alterna foco e recolhimento ao clicar na miniatura", () => {
    const wm = { setFlag: vi.fn(), show: vi.fn() };
    focusSideWidget(wm, 3);
    expect(wm.setFlag).toHaveBeenCalledWith(3, UNDOCKED_FLAG, false);
    expect(wm.show).toHaveBeenCalledWith(3);
    expect(activeSideId.value).toBe(3);
    expect(sideCollapsed.value).toBe(false);

    toggleSideWidget(wm, 3);
    expect(sideCollapsed.value).toBe(true);

    toggleSideWidget(wm, 3);
    expect(sideCollapsed.value).toBe(false);
    expect(activeSideId.value).toBe(3);
  });
});
