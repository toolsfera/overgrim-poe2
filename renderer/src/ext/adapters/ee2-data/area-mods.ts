import { STATS_ITERATOR } from "@/assets/data";
import { cleanEffect } from "./clean-text";

/** Um mod de waystone como o EE2 o conhece no idioma do jogo carregado. */
export interface AreaMod {
  statRef: string;
  /** Texto do mod no idioma do jogo, com `#` no lugar dos números. */
  text: string;
}

/**
 * Mods que podem aparecer em waystones (`fromAreaMods`), na ordem dos dados do EE2.
 * Mesma busca que o map-check do EE2 faz nas configurações dele.
 */
export function listAreaMods(): AreaMod[] {
  const out: AreaMod[] = [];

  for (const stat of STATS_ITERATOR("AreaMods")) {
    if (!stat.fromAreaMods) {
      continue;
    }

    const text = cleanEffect(stat.matchers[0]?.string ?? stat.ref);
    out.push({ statRef: stat.ref, text });
  }

  return out;
}
