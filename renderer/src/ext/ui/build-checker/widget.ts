import type { Anchor, Widget } from "../../adapters/ee2/overlay";

/** Config salva do widget do build checker (o EE2 guarda os widgets na config dele). */
export interface BuildCheckerWidget extends Widget {
  anchor: Anchor;
  /** Arquivo escolhido na pasta do PoB, relativo à pasta. */
  pobFile: string | null;
  /** Endereço do código de um link colado; baixado de novo ao abrir o app. */
  pobLink?: string | null;
  /** `.build.json` escolhido na pasta do jogo, relativo à pasta. */
  planFile: string | null;
  /** Referências web por guia, ou por arquivo PoB quando não há guia. */
  buildLinks?: Record<string, string>;
}

export function buildLinkUrl(input: string): string | null {
  try {
    const url = new URL(input.trim());

    if (
      (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username &&
      !url.password
    ) {
      return url.href;
    }
  } catch {
    // URLs inválidas não são abertas nem salvas.
  }

  return null;
}
