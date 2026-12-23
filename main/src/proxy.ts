import type { IncomingMessage, Server, ServerResponse } from "http";
import { app, net, session } from "electron";
import type { Logger } from "./RemoteLogger";
// [ext] host do backend de preços do addon (null até existir)
import { PRICE_BACKEND_HOST } from "../../ipc/ext/price-backend";
import { isBuildDownload } from "../../ipc/ext/build-links"; // [ext]

const PROXY_HOSTS = [
  { host: "www.pathofexile.com", official: true },
  { host: "ru.pathofexile.com", official: true },
  { host: "pathofexile.tw", official: true },
  { host: "poe.kakaogames.com", official: true },
  { host: "jp.pathofexile.com", official: true },
  { host: "de.pathofexile.com", official: true },
  { host: "es.pathofexile.com", official: true },
  { host: "br.pathofexile.com", official: true },
  { host: "fr.pathofexile.com", official: true },
  { host: "th.pathofexile.com", official: true },
  { host: "poe.ninja", official: false },
  { host: "www.poeprices.info", official: false },
  // me :)
  { host: "api.exiledexchange2.dev", official: false },
  // [ext]
  ...(PRICE_BACKEND_HOST
    ? [{ host: PRICE_BACKEND_HOST, official: false }]
    : []),
];

// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class HttpProxy {
  constructor(
    server: Server,
    logger: Logger,
    // [ext] a sessão do trade vai junto: só a página do app pode pedir
    refuse: (req: IncomingMessage, res: ServerResponse) => boolean,
  ) {
    server.addListener("request", (req, res) => {
      if (!req.url?.startsWith("/proxy/")) return;
      if (refuse(req, res)) return; // [ext]
      const host = req.url.split("/", 3)[2];
      const publicMarket =
        host === "web.poecdn.com" &&
        req.method === "GET" &&
        /^\/proxy\/web\.poecdn\.com\/api\/(?:currency-exchange\/poe2\/\d{10}|endgame-castles\/[^/?#]+)$/.test(req.url);

      // [ext] código de build de um link colado: só leitura, sem os cookies da sessão
      const buildCode = req.method === "GET" && isBuildDownload(req.url);

      const official = PROXY_HOSTS.find(
        (entry) => entry.host === host,
      )?.official;
      if (!publicMarket && !buildCode && official === undefined) return req.destroy();

      for (const key in req.headers) {
        if (
          key.startsWith("sec-") ||
          key === "host" ||
          key === "origin" ||
          key === "content-length"
        ) {
          // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
          delete req.headers[key];
        }
      }

      const proxyReq = net.request({
        url: "https://" + req.url.slice("/proxy/".length),
        method: req.method,
        headers: {
          ...req.headers,
          "user-agent": app.userAgentFallback,
        },
        useSessionCookies: !publicMarket && !buildCode,
        referrerPolicy: "no-referrer-when-downgrade",
      });
      proxyReq.addListener("response", (proxyRes) => {
        try {
          const resHeaders = { ...proxyRes.headers };
          delete resHeaders["content-encoding"];
          delete resHeaders["content-length"];
          delete resHeaders["transfer-encoding"];
          res.writeHead(
            proxyRes.statusCode,
            proxyRes.statusMessage,
            resHeaders,
          );
          const stream = proxyRes as unknown as NodeJS.ReadableStream;
          stream.on("error", (err: Error) => {
            logger.write(`error [proxy] ${err.message} (${host})`);
            res.destroy();
          });
          stream.pipe(res);
        } catch (error) {
          logger.write(`error [proxy] ${(error as Error).message} (${host})`);
          res.destroy();
        }
      });
      proxyReq.addListener("error", (err) => {
        logger.write(`error [proxy] ${err.message} (${host})`);
        res.destroy();
      });
      res.once("close", () => {
        if (!res.writableEnded) proxyReq.abort();
      });

      req.pipe(proxyReq as unknown as NodeJS.WritableStream);
    });
    session.defaultSession.webRequest.onHeadersReceived((details, next) => {
      // Cloudflare sets cookies with Partitioned attribute, however `net.request` API
      // doesn't provide a way to specify partition key, so we simply remove it.
      const cookies = details.responseHeaders?.["set-cookie"];
      if (cookies) {
        details.responseHeaders!["set-cookie"] = cookies.map((cookie) => {
          return cookie
            .split(";")
            .filter((part) => part.trim().toLowerCase() !== "partitioned")
            .join(";");
        });
      }
      next({ responseHeaders: details.responseHeaders });
    });
  }
}
