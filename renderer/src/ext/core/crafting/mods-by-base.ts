import { spawnWeight, type ModTierData, type TierMod } from "./mod-tiers";

/**
 * "Mods por base": o que pode rolar numa base, agrupado por mod (mesmo tipo de
 * afixo e mesmos stats), com a escada de tiers e o que o nível do item permite.
 * Os pesos dos arquivos do PoE 2 são só 0 ou 1, então aqui não há chance: só
 * o que pode sair.
 */

export interface ModGroup {
  key: string;
  gen: "prefix" | "suffix";
  /** Tiers do melhor (T1) para o pior. */
  tiers: TierMod[];
  /** Quantos tiers cabem no nível do item. */
  available: number;
  /** Ids de trade dos stats do grupo. */
  hashes: number[];
}

export interface BaseMods {
  prefixes: ModGroup[];
  suffixes: ModGroup[];
}

/** Classes de item (tipo do PoB) com as bases de cada uma, em ordem alfabética. */
export function itemClasses(data: ModTierData): Map<string, string[]> {
  const out = new Map<string, string[]>();

  for (const [name, base] of Object.entries(data.bases)) {
    const list = out.get(base.type) ?? [];
    list.push(name);
    out.set(base.type, list);
  }

  for (const list of out.values()) {
    list.sort((left, right) => left.localeCompare(right));
  }

  return new Map(
    [...out.entries()].sort(([left], [right]) => left.localeCompare(right)),
  );
}

function groupKey(mod: TierMod): string {
  const hashes = mod.stats
    .map((stat) => stat.hash)
    .sort((left, right) => left - right);
  return `${mod.gen}:${hashes.join(",")}`;
}

/** Os grupos de mods da base; grupos sem nenhum tier no nível vão para o fim. */
export function modsForBase(
  data: ModTierData,
  baseName: string,
  itemLevel: number,
): BaseMods {
  const base = data.bases[baseName];

  if (!base) {
    return { prefixes: [], suffixes: [] };
  }

  const tags = new Set(base.tags);
  const groups = new Map<string, ModGroup>();

  for (const mod of data.mods) {
    if (spawnWeight(mod, tags) <= 0) {
      continue;
    }

    const key = groupKey(mod);
    let group = groups.get(key);

    if (!group) {
      group = {
        key,
        gen: mod.gen,
        tiers: [],
        available: 0,
        hashes: mod.stats.map((stat) => stat.hash),
      };
      groups.set(key, group);
    }

    group.tiers.push(mod);
  }

  const all = [...groups.values()];

  for (const group of all) {
    group.tiers.sort(
      (left, right) =>
        right.level - left.level ||
        (right.stats[0]?.max ?? 0) - (left.stats[0]?.max ?? 0),
    );
    group.available = group.tiers.filter((t) => t.level <= itemLevel).length;
  }

  const order = (left: ModGroup, right: ModGroup) =>
    Number(right.available > 0) - Number(left.available > 0) ||
    left.tiers[left.tiers.length - 1].text.localeCompare(
      right.tiers[right.tiers.length - 1].text,
    );
  return {
    prefixes: all.filter((group) => group.gen === "prefix").sort(order),
    suffixes: all.filter((group) => group.gen === "suffix").sort(order),
  };
}

/** O melhor tier que cabe no nível, se houver. */
export function bestAvailable(
  group: ModGroup,
  itemLevel: number,
): TierMod | undefined {
  return group.tiers.find((t) => t.level <= itemLevel);
}

/** Quantos tiers podem rolar: o total e só prefixos ou só sufixos (presságios de lado). */
export function candidateCounts(mods: BaseMods): {
  prefixes: number;
  suffixes: number;
  groupsPrefix: number;
  groupsSuffix: number;
} {
  const sum = (list: ModGroup[]) =>
    list.reduce((total, group) => total + group.available, 0);
  const groups = (list: ModGroup[]) =>
    list.filter((group) => group.available > 0).length;
  return {
    prefixes: sum(mods.prefixes),
    suffixes: sum(mods.suffixes),
    groupsPrefix: groups(mods.prefixes),
    groupsSuffix: groups(mods.suffixes),
  };
}

/** Grupo que tem estes ids de trade (para marcar os mods que o item já tem). */
export function groupHasStats(group: ModGroup, hashes: number[]): boolean {
  return hashes.some((hash) => group.hashes.includes(hash));
}
