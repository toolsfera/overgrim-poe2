import { afterEach, describe, expect, it } from "vitest";
import { reactive } from "vue";
import type { Config } from "@/web/Config";
import {
  answerUnsaved,
  askUnsavedChoice,
  hasUnsavedChanges,
  isFieldDirty,
  isListChanged,
  isModelDirty,
  originalOf,
  snapshotCopy,
  startTracking,
  stopTracking,
  unsavedDialogOpen,
} from "./unsaved-store";

function makeConfig() {
  return reactive({
    fontSize: 16,
    commands: [
      { text: "/hideout", send: true },
      { text: "/exit", send: false },
    ],
    widgets: [
      { wmType: "item-check", maps: { profile: 1, selectedStats: [] } },
    ],
  }) as unknown as Config & {
    commands: Array<{ text: string; send: boolean }>;
  };
}

afterEach(() => stopTracking());

describe("unsaved-store", () => {
  it("sem rastreio nada conta como alterado", () => {
    const config = makeConfig();
    config.fontSize = 20;
    expect(hasUnsavedChanges.value).toBe(false);
    expect(isFieldDirty(config, "fontSize")).toBe(false);
  });

  it("marca o campo alterado e desmarca ao voltar o valor", () => {
    const config = makeConfig();
    startTracking(config);
    expect(hasUnsavedChanges.value).toBe(false);

    config.fontSize = 20;
    expect(isFieldDirty(config, "fontSize")).toBe(true);
    expect(hasUnsavedChanges.value).toBe(true);

    config.fontSize = 16;
    expect(isFieldDirty(config, "fontSize")).toBe(false);
    expect(hasUnsavedChanges.value).toBe(false);
  });

  it("compara campos dentro de itens de lista", () => {
    const config = makeConfig();
    startTracking(config);
    config.commands[1].send = true;
    expect(isFieldDirty(config.commands[1], "send")).toBe(true);
    expect(isFieldDirty(config.commands[0], "send")).toBe(false);
  });

  it("item novo conta como alterado", () => {
    const config = makeConfig();
    startTracking(config);
    config.commands.push({ text: "", send: true });
    expect(isFieldDirty(config.commands[2], "text")).toBe(true);
  });

  it("lista: remover ou reordenar é alteração; mudar dentro do item não", () => {
    const config = makeConfig();
    startTracking(config);
    config.commands[0].text = "/menagerie";
    expect(isListChanged(config.commands)).toBe(false);

    config.commands.splice(1, 1);
    expect(isListChanged(config.commands)).toBe(true);
  });

  it("lista trocada inteira compara com o original informado", () => {
    const config = makeConfig();
    startTracking(config);
    const before = originalOf(config)!.commands;
    config.commands = [...config.commands];
    expect(isListChanged(config.commands, before)).toBe(false);
    config.commands = [config.commands[1], config.commands[0]];
    expect(isListChanged(config.commands, before)).toBe(true);
  });

  it("modelo do _configModelValue usa a origem guardada", () => {
    const config = makeConfig();
    startTracking(config);
    const model = { value: 0, extSource: { obj: config, key: "fontSize" } };
    expect(isModelDirty(model)).toBe(false);
    config.fontSize = 12;
    expect(isModelDirty(model)).toBe(true);
    expect(isModelDirty({ value: 1 })).toBe(false);
  });

  it("completa as chaves do addon antes do retrato (abrir não é alteração)", () => {
    const config = makeConfig();
    startTracking(config);
    expect((config as unknown as { ext?: unknown }).ext).toBeDefined();
    expect(hasUnsavedChanges.value).toBe(false);
  });

  it("snapshotCopy devolve o original para desfazer", () => {
    const config = makeConfig();
    startTracking(config);
    config.fontSize = 30;
    expect(snapshotCopy()!.fontSize).toBe(16);
  });

  it("diálogo: a escolha resolve a promessa e fecha", async () => {
    const choice = askUnsavedChoice();
    expect(unsavedDialogOpen.value).toBe(true);
    answerUnsaved("discard");
    await expect(choice).resolves.toBe("discard");
    expect(unsavedDialogOpen.value).toBe(false);
  });
});
