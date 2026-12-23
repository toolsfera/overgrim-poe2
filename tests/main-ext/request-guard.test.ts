import type { IncomingMessage } from "node:http";
import { describe, expect, it } from "vitest";
import {
  appOrigins,
  isFromAppPage,
} from "../../main/src/ext/http/request-guard";

const own = appOrigins(8600);
const from = (headers: Record<string, string>, needsOrigin = false) =>
  isFromAppPage({ headers } as unknown as IncomingMessage, own, {
    needsOrigin,
  });
const host = "localhost:8600";

describe("quem pode usar o servidor do app", () => {
  it("a própria página, com ou sem Origin", () => {
    expect(from({ host, origin: "http://localhost:8600" }, true)).toBe(true);
    expect(from({ host, "sec-fetch-site": "same-origin" })).toBe(true);
  });

  it("nenhum outro site, nem pelo WebSocket", () => {
    expect(from({ host, origin: "https://exemplo.com" }, true)).toBe(false);
    expect(from({ host, origin: "null" }, true)).toBe(false);
    expect(from({ host }, true)).toBe(false);
    expect(from({ host, "sec-fetch-site": "cross-site" })).toBe(false);
  });

  it("nem um domínio de fora apontado para esta máquina", () => {
    const rebound = "malicioso.com:8600";
    expect(from({ host: rebound, origin: `http://${rebound}` }, true)).toBe(
      false,
    );
    expect(from({ host: rebound, "sec-fetch-site": "same-origin" })).toBe(
      false,
    );
  });

  it("outra porta deste computador também é outro site", () => {
    expect(from({ host, origin: "http://localhost:3000" }, true)).toBe(false);
  });

  it("com --listen, vale o endereço escolhido", () => {
    const lan = appOrigins(8600, undefined, "192.168.0.10");
    const req = {
      headers: {
        host: "192.168.0.10:8600",
        origin: "http://192.168.0.10:8600",
      },
    } as unknown as IncomingMessage;
    expect(isFromAppPage(req, lan, { needsOrigin: true })).toBe(true);
  });
});
