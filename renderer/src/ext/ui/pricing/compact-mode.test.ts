import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Config } from "@/web/Config";

import { isCompact, toggleCompact } from "./compact-mode";

const { config, saveConfig } = vi.hoisted(() => ({
  config: { widgets: [{ wmType: "price-check", wmWants: "show" }] } as {
    widgets: object[];
    ext?: object;
  },
  saveConfig: vi.fn(),
}));
vi.mock("@/web/Config", () => ({
  AppConfig: () => config as unknown as Config,
  saveConfig,
}));

describe("modo compacto", () => {
  beforeEach(() => {
    delete config.ext;
  });

  it("vai e volta sem salvar: a config salva chega com a janela do item fechada", () => {
    expect(isCompact()).toBe(false);
    toggleCompact();
    expect(isCompact()).toBe(true);
    toggleCompact();
    expect(isCompact()).toBe(false);
    expect(saveConfig).not.toHaveBeenCalled();
  });
});
