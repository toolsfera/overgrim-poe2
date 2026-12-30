import { ok } from "neverthrow";
import { expect, it, vi } from "vitest";
import { pobApp } from "../../adapters/host/build-files-client";
import { showToast } from "../toast/toast-store";
import { pobUpdating, usePobUpdate } from "./pob-update";
import { registerBuildRefresh } from "./selected-build";

vi.mock("../i18n", () => ({ useExtI18n: () => ({ t: (key: string) => key }) }));
vi.mock("../toast/toast-store", () => ({ showToast: vi.fn() }));
vi.mock("../../adapters/host/build-files-client", () => ({ pobApp: vi.fn() }));

const exe = "C:/PoB/Path of Building-PoE2.exe";

it("mantém o progresso até a releitura mesmo quando a importação já terminou", async () => {
  const reload = Promise.withResolvers<void>();
  const refresh = vi.fn(() => reload.promise);
  const unregister = registerBuildRefresh(refresh);
  vi.mocked(pobApp).mockResolvedValue(
    ok({ ok: true, exe, running: true, sync: { state: "done" } }),
  );
  vi.mocked(showToast).mockClear();

  const { update } = usePobUpdate();
  const pending = update(true);

  try {
    expect(pobUpdating.value).toBe(true);
    await vi.waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    expect(pobUpdating.value).toBe(true);
    expect(showToast).not.toHaveBeenCalled();
    expect(await update()).toBe("blocked");
    expect(pobApp).toHaveBeenCalledOnce();
    reload.resolve();
    expect(await pending).toBe("done");
    expect(pobUpdating.value).toBe(false);
    expect(showToast).toHaveBeenCalledWith({
      summary: "build_checker.pob_app.synced",
    });
  } finally {
    reload.resolve();
    await pending;
    unregister();
  }
});

it("encerra o indicador quando a releitura falha", async () => {
  const unregister = registerBuildRefresh(async () => {
    throw new Error("falha na leitura");
  });
  vi.mocked(pobApp).mockResolvedValue(
    ok({ ok: true, exe, running: true, sync: { state: "done" } }),
  );

  try {
    expect(await usePobUpdate().update()).toBe("blocked");
    expect(pobUpdating.value).toBe(false);
  } finally {
    unregister();
  }
});
