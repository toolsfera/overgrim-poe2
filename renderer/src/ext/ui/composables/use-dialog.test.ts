import { effectScope, nextTick, ref } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { closeTopDialog, useDialog } from "./use-dialog";

const host = vi.hoisted(() => ({
  isElectron: true,
  isSettingsWindow: false,
  sendEvent: vi.fn(),
  onEvent: vi.fn(),
}));
vi.mock("@/web/background/IPC", () => ({ Host: host }));

const lastSent = () => host.sendEvent.mock.calls.at(-1)?.[0].payload.open;

describe("useDialog", () => {
  beforeEach(() => host.sendEvent.mockClear());

  it("fecha só o diálogo de cima e avisa enquanto sobrar algum", async () => {
    const below = ref(true);
    const above = ref(false);
    const scope = effectScope();
    scope.run(() => {
      useDialog(
        () => below.value,
        () => (below.value = false),
      );
      useDialog(
        () => above.value,
        () => (above.value = false),
      );
    });
    above.value = true;
    await nextTick();
    expect(lastSent()).toBe(true);

    closeTopDialog();
    await nextTick();
    expect([below.value, above.value]).toEqual([true, false]);
    expect(lastSent()).toBe(true);

    closeTopDialog();
    await nextTick();
    expect(below.value).toBe(false);
    expect(lastSent()).toBe(false);
    scope.stop();
  });

  it("diálogo que some da tela sem fechar não segura o Esc", () => {
    const scope = effectScope();
    scope.run(() =>
      useDialog(
        () => true,
        () => undefined,
      ),
    );
    expect(lastSent()).toBe(true);
    scope.stop();
    expect(lastSent()).toBe(false);
  });
});
