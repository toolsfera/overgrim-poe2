import { beforeEach, expect, it, vi } from "vitest";

import { travelToHideout } from "./travel-to-hideout";

const proxy = vi.hoisted(() => vi.fn());
vi.mock("@/web/background/IPC", () => ({ Host: { proxy } }));
vi.mock("@/web/Config", () => ({ poeWebApi: () => "www.pathofexile.com" }));

const reply = (status: number, body: unknown) =>
  proxy.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));

beforeEach(() => proxy.mockReset());

it("faz um pedido só, com o código do anúncio", async () => {
  reply(200, { success: true });
  expect((await travelToHideout("abc")).isOk()).toBe(true);
  expect(proxy).toHaveBeenCalledTimes(1);
  const [url, init] = proxy.mock.calls[0];
  expect(url).toBe("www.pathofexile.com/api/trade2/whisper");
  expect(JSON.parse(init.body)).toEqual({ token: "abc" });
});

it("não repete o pedido quando falha e diz o motivo", async () => {
  for (const [status, kind] of [
    [401, "login"],
    [404, "expired"],
    [429, "rate-limit"],
    [500, "failed"],
  ] as const) {
    proxy.mockClear();
    reply(status, { error: { message: "x" } });
    const result = await travelToHideout("abc");
    expect(result._unsafeUnwrapErr().kind).toBe(kind);
    expect(proxy).toHaveBeenCalledTimes(1);
  }
});
