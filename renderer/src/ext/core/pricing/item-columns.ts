/** Largura da janela de preço sozinha, em rem. */
export const PRICE_REM = 42;
/** Menos que isto por lado corta os campos da busca. */
const HALF_MIN_REM = 34;

/**
 * Largura de cada metade (build e craft de um lado, preço do outro), em rem; `null` quando
 * não cabem lado a lado e viram abas. `available` é o espaço ao lado do painel do jogo.
 */
export function halfWidth(available: number): number | null {
  const half = Math.min(PRICE_REM, available / 2);
  return half >= HALF_MIN_REM ? half : null;
}
