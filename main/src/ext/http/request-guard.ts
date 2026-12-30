import type { IncomingMessage } from "http";
import { EXT_CLIENT_HEADER } from "../../../../ipc/ext/ai";

const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);

/**
 * As rotas do addon podem executar programas (IA), então só atendem o próprio app:
 *
 * - conexão vinda desta máquina, mesmo que o EE2 tenha sido aberto com `--listen`
 *   num endereço de rede;
 * - cabeçalho próprio presente: um site no navegador só o envia para cá depois de um
 *   preflight de CORS, e o servidor nunca responde a preflights com permissão;
 * - `Origin`, quando existe, igual ao endereço que o app usa para carregar a interface.
 */
export function isTrustedAppRequest(
  req: IncomingMessage,
  allowedOrigins: ReadonlySet<string>,
): boolean {
  if (!LOOPBACK.has(req.socket.remoteAddress ?? "")) {
    return false;
  }

  if (req.headers[EXT_CLIENT_HEADER] !== "1") {
    return false;
  }

  const origin = req.headers.origin;
  return origin === undefined || allowedOrigins.has(origin);
}

/** Origens da interface: o próprio servidor e, em desenvolvimento, o servidor do Vite. */
export function appOrigins(
  port: number,
  devServerUrl?: string,
  /** O endereço de `--listen`, quando a pessoa abre o app para outro aparelho. */
  listenHost?: string,
): Set<string> {
  const origins = new Set([
    `http://127.0.0.1:${port}`,
    `http://localhost:${port}`,
  ]);

  if (listenHost) {
    origins.add(`http://${listenHost}:${port}`);
  }

  if (devServerUrl) {
    origins.add(new URL(devServerUrl).origin);
  }

  return origins;
}

/**
 * O resto do servidor (canal `/events`, `/config`, `/proxy`, `/uploads`), que vem do EE2 e não manda o
 * cabeçalho acima. Um site aberto no navegador alcança o 127.0.0.1, e um WebSocket nem passa por CORS:
 * sem isto ele poderia ler os itens copiados e trocar a configuração do app.
 *
 * O `Host` barra um domínio de fora apontado para esta máquina; `Origin` e `Sec-Fetch-Site`, a página
 * de outro endereço.
 */
export function isFromAppPage(
  req: IncomingMessage,
  allowedOrigins: ReadonlySet<string>,
  { needsOrigin = false } = {},
): boolean {
  const hosts = [...allowedOrigins].map((origin) => new URL(origin).host);

  if (!hosts.includes(req.headers.host ?? "")) {
    return false;
  }

  const { origin } = req.headers;

  if (origin !== undefined) {
    return allowedOrigins.has(origin);
  }

  if (needsOrigin) {
    return false;
  }

  const site = req.headers["sec-fetch-site"];
  return site === undefined || site === "same-origin" || site === "none";
}
