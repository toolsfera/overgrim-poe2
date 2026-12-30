import type { AffixSide } from "./item-diagnosis";
import { spawnWeight, type ModTierData, type TierMod } from "./mod-tiers";

/** Um tipo de mod que pode entrar no espaço livre, pelo melhor tier que o nível permite. */
export interface PoolMod {
  group: string;
  /** Texto em inglês do PoB, ex.: "+(16-20)% to Fire Resistance". */
  text: string;
  /** O tier do meio entre os que o nível permite: o que é razoável esperar. */
  typical: string;
}

/**
 * O que um Orbe Exaltado pode adicionar num lado: quantos tipos de mod rolam e quais
 * ajudam a build. Conta tipos, não chance: os dados do PoB não trazem os pesos reais
 * do jogo (todo mod que rola vale 1), então uma porcentagem seria inventada.
 */
export interface AddPool {
  side: AffixSide;
  total: number;
  useful: PoolMod[];
}

export function addPool(
  data: ModTierData,
  base: string,
  itemLevel: number,
  side: AffixSide,
  /** Grupos que o item já tem: o jogo não repete o grupo. */
  taken: ReadonlySet<string>,
  helps: (text: string) => boolean,
): AddPool | undefined {
  const info = data.bases[base];

  if (!info) {
    return undefined;
  }

  const tags = new Set(info.tags);
  const groups = new Map<string, TierMod[]>();

  for (const mod of data.mods) {
    if (mod.gen !== side || mod.level > itemLevel) {
      continue;
    }

    if (taken.has(mod.group) || spawnWeight(mod, tags) <= 0) {
      continue;
    }

    const group = groups.get(mod.group);

    if (group) {
      group.push(mod);
    } else {
      groups.set(mod.group, [mod]);
    }
  }

  const useful = [...groups].flatMap(([group, mods]) => {
    // Do melhor ao pior; empate de nível fica na ordem dos dados.
    const sorted = [...mods].sort((left, right) => right.level - left.level);
    const { text } = sorted[0];

    if (!helps(text)) {
      return [];
    }

    return [{ group, text, typical: sorted[sorted.length >> 1].text }];
  });
  return { side, total: groups.size, useful };
}
