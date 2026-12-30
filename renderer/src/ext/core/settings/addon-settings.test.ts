import { readPieces } from "@ipc/ext/pieces";
import { describe, expect, it } from "vitest";
import {
  defaultAddonSettings,
  joinArgs,
  readAddonSettings,
  readBuilderTerms,
  splitArgs,
} from "./addon-settings";

describe("readAddonSettings", () => {
  it("devolve o padrão para valores ausentes ou de outro tipo", () => {
    expect(readAddonSettings(undefined)).toEqual(defaultAddonSettings());
    expect(readAddonSettings("x")).toEqual(defaultAddonSettings());
    expect(readAddonSettings([])).toEqual(defaultAddonSettings());
  });

  it("mantém os campos válidos e corrige só os inválidos", () => {
    const settings = readAddonSettings({
      ai: {
        enabled: true,
        command: "claude",
        args: ["-p", 3],
        timeoutSeconds: "60",
      },
      priceCheck: { showNinjaPrice: false },
      trade: { userAgentContact: "contato" },
    });
    expect(settings.ai).toEqual({
      enabled: true,
      command: "claude",
      args: ["-p"],
      // "60" em texto é inválido: volta ao padrão.
      timeoutSeconds: 120,
      translateNotes: false,
    });
    expect(settings.priceCheck).toEqual({
      showNinjaPrice: false,
      showRareEstimate: true,
      showUniqueRank: true,
      showModTiers: true,
      showPotential: true,
      showSideViews: true,
      travelToHideout: false,
      funReactions: true,
      compact: false,
    });
    expect(settings.trade.userAgentContact).toBe("contato");
  });

  it("modo compacto fica ligado depois de salvo", () => {
    expect(
      readAddonSettings({ priceCheck: { compact: true } }).priceCheck.compact,
    ).toBe(true);
  });

  it("modo zoeira pode ser desligado", () => {
    expect(
      readAddonSettings({ priceCheck: { funReactions: false } }).priceCheck
        .funReactions,
    ).toBe(false);
  });

  it("autoUpdate e startWithWindows vêm desligados e aceitam booleanos", () => {
    const defaults = readAddonSettings(undefined);
    expect(defaults.autoUpdate).toBe(false);
    expect(defaults.startWithWindows).toBe(false);

    const enabled = readAddonSettings({
      autoUpdate: true,
      startWithWindows: true,
    });
    expect(enabled.autoUpdate).toBe(true);
    expect(enabled.startWithWindows).toBe(true);

    const invalid = readAddonSettings({
      autoUpdate: "sim",
      startWithWindows: 1,
    });
    expect(invalid.autoUpdate).toBe(false);
    expect(invalid.startWithWindows).toBe(false);
  });

  it("aparência valida skin conhecida e faz fallback para o padrão", () => {
    expect(readAddonSettings(undefined).appearance).toEqual({
      skin: "overgrim",
      ornateFrames: true,
      textureOpacity: 14,
      fadeMs: 150,
      edgePadding: 10,
      pieces: readPieces(null),
    });
    expect(
      readAddonSettings({
        appearance: {
          skin: "templo-vaal",
          ornateFrames: false,
          textureOpacity: 22,
        },
      }).appearance,
    ).toEqual({
      skin: "templo-vaal",
      ornateFrames: false,
      textureOpacity: 22,
      fadeMs: 150,
      edgePadding: 10,
      pieces: readPieces(null),
    });
    expect(
      readAddonSettings({
        appearance: {
          skin: "inexistente",
          ornateFrames: "nao",
          textureOpacity: 99,
        },
      }).appearance,
    ).toEqual({
      skin: "overgrim",
      ornateFrames: true,
      textureOpacity: 40,
      fadeMs: 150,
      edgePadding: 10,
      pieces: readPieces(null),
    });
    expect(
      readAddonSettings({ appearance: { textureOpacity: -5 } }).appearance
        .textureOpacity,
    ).toBe(0);
    expect(
      readAddonSettings({ appearance: { textureOpacity: "abc" } }).appearance
        .textureOpacity,
    ).toBe(14);
  });

  it("limita o timeout da IA", () => {
    expect(
      readAddonSettings({ ai: { timeoutSeconds: 1 } }).ai.timeoutSeconds,
    ).toBe(5);
    expect(
      readAddonSettings({ ai: { timeoutSeconds: 9999 } }).ai.timeoutSeconds,
    ).toBe(600);
    expect(
      readAddonSettings({ ai: { timeoutSeconds: 30.6 } }).ai.timeoutSeconds,
    ).toBe(31);
  });

  it("buscas salvas: ids simples, textos limpos, sem repetir, até 20", () => {
    const many = Array.from({ length: 30 }, (_, i) => `busca ${i}`);
    const settings = readAddonSettings({
      guides: {
        savedSearches: {
          "omens": ["  caos ", "caos", "", 3, "exaltado"],
          "essences": many,
          "../x": ["vida"],
          "runes": "vida",
          "empty": [""],
        },
      },
    });
    expect(settings.guides.savedSearches).toEqual({
      omens: ["caos", "exaltado"],
      essences: many.slice(0, 20),
    });
  });
});

describe("buscas do jogo salvas", () => {
  it("termos do montador: só tipo e papel conhecidos, mínimo só em stat", () => {
    expect(
      readBuilderTerms([
        { kind: "stat", role: "all", value: "# to maximum Life", min: 60.7 },
        { kind: "text", role: "none", value: "queimado", min: 3 },
        { kind: "regex", role: "talvez", value: "x" },
        { kind: "text", role: "any", value: "  " },
        { kind: "stat", role: "any", value: "y", min: -1 },
      ]),
    ).toEqual([
      { kind: "stat", role: "all", value: "# to maximum Life", min: 60 },
      { kind: "text", role: "none", value: "queimado" },
      { kind: "stat", role: "any", value: "y" },
    ]);
  });

  it("guardam nome e texto limpos, sem nome repetido", () => {
    const settings = readAddonSettings({
      gameSearch: {
        saved: [
          { name: " Botas ", text: ' "movimento" ', hotkey: "  " },
          { name: "Botas", text: "outra" },
          { name: "", text: "x" },
          { name: "Sem texto", text: "  " },
          "lixo",
        ],
      },
    });
    expect(settings.gameSearch.saved).toEqual([
      { name: "Botas", text: '"movimento"', hotkey: null },
    ]);
  });
});

describe("busca geral", () => {
  it("guarda o atalho e trata vazio como sem atalho", () => {
    expect(
      readAddonSettings({ lookup: { hotkey: "Ctrl + Space" } }).lookup,
    ).toEqual({ hotkey: "Ctrl + Space" });
    expect(readAddonSettings({ lookup: { hotkey: "  " } }).lookup).toEqual({
      hotkey: null,
    });
    expect(readAddonSettings({}).lookup).toEqual({ hotkey: null });
  });
});

describe("splitArgs / joinArgs", () => {
  it("separa por espaços e agrupa por aspas", () => {
    expect(splitArgs(`-p --model "a b"  x`)).toEqual([
      "-p",
      "--model",
      "a b",
      "x",
    ]);
    expect(splitArgs("   ")).toEqual([]);
  });

  it("ida e volta preserva os argumentos", () => {
    const args = ["-p", "com espaço", "", "x"];
    expect(splitArgs(joinArgs(args))).toEqual(args);
  });
});
