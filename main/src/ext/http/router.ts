import type { IncomingMessage, Server, ServerResponse } from "http";
import type { AddressInfo } from "net";
import { EXT_API_PREFIX } from "../../../../ipc/ext/ai";
import { appOrigins, isTrustedAppRequest } from "./request-guard";

/** Recusa com um código que a tela conhece: vira `{ error: code, ...details }`. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly details: object = {},
  ) {
    super(code);
  }
}

/** O corpo passou do limite e a conexão já foi encerrada: não há a quem responder. */
class BodyTooLarge extends Error {}

export interface RouteRequest {
  url: URL;
  /** O que sobra do caminho numa rota de prefixo. */
  rest: string;
  readText: (maxBytes: number) => Promise<string>;
}

export interface Route {
  method: "GET" | "POST" | "PUT";
  path: string;
  /** Atende também o que vem depois de `path`, em `rest`. */
  prefix?: boolean;
  /** O que devolver vira JSON com 200; `undefined` vira 204, sem corpo. */
  handle: (request: RouteRequest) => unknown;
}

/**
 * Rotas HTTP do addon, em `/ext-api/`. Ficam no mesmo servidor do EE2 (que já serve
 * `/config` e `/uploads`), então não mudam o protocolo de eventos do upstream.
 */
export function serveRoutes(
  server: Server,
  routes: readonly Route[],
  devServerUrl?: string,
): void {
  server.addListener("request", (req, res) => {
    if (!req.url?.startsWith(EXT_API_PREFIX)) {
      return;
    }

    const port = (server.address() as AddressInfo | null)?.port ?? 0;

    if (!isTrustedAppRequest(req, appOrigins(port, devServerUrl))) {
      sendJson(res, 403, { error: "forbidden" });
      return;
    }

    void answer(routes, req, res).catch((error: unknown) => {
      if (!res.headersSent) {
        sendJson(res, 500, { error: String(error) });
      }
    });
  });
}

async function answer(
  routes: readonly Route[],
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const url = new URL(req.url ?? "/", "http://app");
  const route = routes.find(
    ({ method, path, prefix }) =>
      method === req.method &&
      (prefix ? url.pathname.startsWith(path) : url.pathname === path),
  );

  try {
    if (!route) {
      throw new HttpError(404, "not-found");
    }

    const body = await route.handle({
      url,
      rest: url.pathname.slice(route.path.length),
      readText: async (maxBytes) => await readText(req, maxBytes),
    });

    if (body === undefined) {
      res.statusCode = 204;
      res.end();
      return;
    }

    sendJson(res, 200, body);
  } catch (error) {
    if (error instanceof BodyTooLarge) {
      return;
    }

    if (!(error instanceof HttpError)) {
      throw error;
    }

    sendJson(res, error.status, { error: error.code, ...error.details });
  }
}

async function readText(
  req: IncomingMessage,
  maxBytes: number,
): Promise<string> {
  return await new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;

    req.on("data", (chunk: Buffer) => {
      size += chunk.length;

      if (size > maxBytes) {
        req.destroy();
        reject(new BodyTooLarge());
        return;
      }

      chunks.push(chunk);
    });
    req.on("end", () => {
      resolve(Buffer.concat(chunks).toString("utf8"));
    });
    req.on("error", () => {
      reject(new BodyTooLarge());
    });
  });
}

/** `undefined` quando o texto não é JSON. */
export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(body));
}
