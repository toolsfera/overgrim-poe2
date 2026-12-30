import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { EXT_CLIENT_HEADER } from "../../ipc/ext/ai";
import {
  HttpError,
  serveRoutes,
  type Route,
} from "../../main/src/ext/http/router";

const open = vi.fn();
const routes: Route[] = [
  { method: "GET", path: "/ext-api/thing", handle: () => ({ name: "orbe" }) },
  { method: "POST", path: "/ext-api/thing", handle: open },
  {
    method: "GET",
    path: "/ext-api/files/",
    prefix: true,
    handle: ({ rest, url }) => ({ rest, kind: url.searchParams.get("kind") }),
  },
  {
    method: "PUT",
    path: "/ext-api/small",
    handle: async ({ readText }) => ({ body: await readText(4) }),
  },
  {
    method: "GET",
    path: "/ext-api/blocked",
    handle: () => {
      throw new HttpError(403, "blocked", { folder: "Documents" });
    },
  },
  {
    method: "GET",
    path: "/ext-api/broken",
    handle: async () => await Promise.reject(new Error("quebrou")),
  },
];

let server: Server;
let base: string;
beforeEach(async () => {
  open.mockReset();
  server = createServer();
  serveRoutes(server, routes);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/ext-api`;
});
afterEach(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

const call = async (path: string, init: RequestInit = {}) =>
  await fetch(base + path, {
    ...init,
    headers: { [EXT_CLIENT_HEADER]: "1", ...init.headers },
  });

it("escolhe pelo caminho e pelo método", async () => {
  expect(await (await call("/thing")).json()).toEqual({ name: "orbe" });
  expect(open).not.toHaveBeenCalled();
  const posted = await call("/thing", { method: "POST" });
  expect([posted.status, await posted.text()]).toEqual([204, ""]);
  expect(open).toHaveBeenCalledOnce();
});

it("rota de prefixo recebe o resto do caminho", async () => {
  const response = await call("/files/lich.xml?kind=pob");
  expect(await response.json()).toEqual({ rest: "lich.xml", kind: "pob" });
});

it("caminho ou método desconhecido é 404", async () => {
  for (const response of [
    await call("/nada"),
    await call("/thing", { method: "PUT" }),
    await call("/thing/mais"),
  ]) {
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "not-found" });
  }
});

it("HttpError vira o código que a tela conhece, com os detalhes", async () => {
  const response = await call("/blocked");
  expect(response.status).toBe(403);
  expect(await response.json()).toEqual({
    error: "blocked",
    folder: "Documents",
  });
});

it("erro inesperado é 500 e o servidor continua de pé", async () => {
  const response = await call("/broken");
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({ error: "Error: quebrou" });
  expect((await call("/thing")).status).toBe(200);
});

it("corpo acima do limite encerra a conexão", async () => {
  const small = await call("/small", { method: "PUT", body: "1234" });
  expect(await small.json()).toEqual({ body: "1234" });
  await expect(
    call("/small", { method: "PUT", body: "x".repeat(200_000) }),
  ).rejects.toThrow();
});

it("a guarda vale para toda rota, antes de qualquer coisa", async () => {
  const noHeader = await fetch(`${base}/thing`, { method: "POST" });
  const otherSite = await call("/thing", {
    method: "POST",
    headers: { origin: "https://exemplo.com" },
  });
  expect([noHeader.status, otherSite.status]).toEqual([403, 403]);
  expect(open).not.toHaveBeenCalled();
});
