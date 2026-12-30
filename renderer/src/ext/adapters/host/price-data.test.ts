import { describe, expect, it, vi } from "vitest";
import { fetchPriceData } from "./price-data";

const okResponse = (body: string) => new Response(body, { status: 200 });

describe("fetchPriceData", () => {
  it("sem backend, chama só o proxy do EE2", async () => {
    const proxy = vi.fn<(url: string) => Promise<Response>>(async () =>
      okResponse("ee2"),
    );
    const res = await fetchPriceData(proxy, "data/x.json", undefined, null);
    expect(await res.text()).toBe("ee2");
    expect(proxy.mock.calls.map((call) => call[0])).toEqual([
      "api.exiledexchange2.dev/proxy/data/x.json",
    ]);
  });

  it("backend fora do ar cai no EE2", async () => {
    const proxy = vi.fn(async (url: string) => {
      if (url.startsWith("meu.backend")) {
        throw new TypeError("Failed to fetch");
      }

      return okResponse("ee2");
    });
    const res = await fetchPriceData(
      proxy,
      "data/x.json",
      undefined,
      "meu.backend",
    );
    expect(await res.text()).toBe("ee2");
    expect(proxy).toHaveBeenCalledTimes(2);
  });

  it("backend com erro HTTP também cai no EE2; o backend OK é usado direto", async () => {
    const failing = vi.fn(async (url: string) =>
      url.startsWith("meu.backend")
        ? new Response("", { status: 503 })
        : okResponse("ee2"),
    );
    expect(
      await (
        await fetchPriceData(failing, "a", undefined, "meu.backend")
      ).text(),
    ).toBe("ee2");

    const healthy = vi.fn(async () => okResponse("nosso"));
    expect(
      await (
        await fetchPriceData(healthy, "a", undefined, "meu.backend")
      ).text(),
    ).toBe("nosso");
    expect(healthy).toHaveBeenCalledTimes(1);
  });

  it("cancelamento não tenta a próxima fonte", async () => {
    const abort = Object.assign(new Error("aborted"), { name: "AbortError" });
    const proxy = vi.fn(async () => {
      throw abort;
    });
    await expect(
      fetchPriceData(proxy, "a", undefined, "meu.backend"),
    ).rejects.toBe(abort);
    expect(proxy).toHaveBeenCalledTimes(1);
  });

  it("todas falhando: devolve a última resposta de erro", async () => {
    const proxy = vi.fn(async () => new Response("", { status: 500 }));
    expect(
      (await fetchPriceData(proxy, "a", undefined, "meu.backend")).status,
    ).toBe(500);
  });
});
