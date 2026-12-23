// @ts-check
const TRIES = 4;

/**
 * Só o 404 diz que a imagem não existe. Servidor ocupado ou rede caída tenta de novo e, se insistir,
 * derruba o passo: assim fica o arquivo antigo, em vez de um sem o ícone.
 */
export async function imageExists(
  /** @type {string} */ url,
  { ask = globalThis.fetch, waitMs = 1000 } = {},
) {
  let problem = "";
  for (let i = 0; i < TRIES; i++) {
    if (i) await new Promise((resolve) => setTimeout(resolve, waitMs * i));
    try {
      const { ok, status } = await ask(url, {
        method: "HEAD",
        signal: AbortSignal.timeout(20_000),
      });
      if (ok) return true;
      if (status === 404) return false;
      problem = `HTTP ${status}`;
    } catch (e) {
      problem = /** @type {Error} */ (e).message;
    }
  }
  throw new Error(`${url}: ${problem}`);
}
