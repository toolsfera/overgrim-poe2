/**
 * Busca do próximo upgrade de um lugar do equipamento: itens do mesmo tipo, que o
 * personagem já pode usar, com pelo menos alguns dos stats que o guia pede ali.
 * Só "comprar imediatamente" (os itens do Mercado do jogo), do mais barato.
 */

export interface UpgradeStat {
  /** Id do stat no trade (ex.: `pseudo.pseudo_total_life`). */
  id: string;
  /** Lugar na lista do guia (1 = mais importante); sem guia, a ordem das lacunas. */
  rank: number;
}

export interface GuideUpgradeSearch {
  /** Categoria do trade (ex.: `weapon.sceptre`). */
  category?: string;
  /**
   * Única que o guia pede (nome do trade): a busca vira por ela, sem stats nem
   * limite de nível (o guia já a pede nesta etapa).
   */
  uniqueName?: string;
  /** Base exigida (nome do trade), quando ela concede uma habilidade da build. */
  baseType?: string;
  /** Nível do personagem: o item tem de caber nele. */
  level?: number;
  stats: readonly UpgradeStat[];
}

/** Quantos stats do guia entram na busca e quantos o item precisa ter. */
export const UPGRADE_STAT_LIMIT = 6;
export const UPGRADE_MIN_MATCHES = 3;

export function upgradeMinMatches(stats: number): number {
  return Math.min(UPGRADE_MIN_MATCHES, stats);
}

/** Os stats mais importantes, sem repetir o mesmo id. */
export function topUpgradeStats(stats: readonly UpgradeStat[]): UpgradeStat[] {
  const seen = new Set<string>();
  return [...stats]
    .sort((left, right) => left.rank - right.rank)
    .filter((stat) => {
      if (seen.has(stat.id)) {
        return false;
      }

      seen.add(stat.id);
      return true;
    })
    .slice(0, UPGRADE_STAT_LIMIT);
}

/**
 * Quão exigente é a busca: `strict` = o stat nº 1 do guia e mais 3 da lista;
 * `medium` = o nº 1 e mais 2; `loose` = 3 quaisquer. Tenta-se nessa ordem até vir algo,
 * para não mostrar só o mais barato com stats fracos.
 */
export type UpgradeStrictness = "strict" | "medium" | "loose";

export function upgradeSteps(stats: number): UpgradeStrictness[] {
  return stats >= 3 ? ["strict", "medium", "loose"] : ["loose"];
}

function statGroups(
  stats: readonly UpgradeStat[],
  strictness: UpgradeStrictness,
) {
  if (!stats.length) {
    return [{ type: "and", filters: [] }];
  }

  if (strictness === "loose" || stats.length < 3) {
    return [
      {
        type: "count",
        value: { min: upgradeMinMatches(stats.length) },
        filters: stats.map((stat) => ({ id: stat.id })),
      },
    ];
  }

  const [top, ...rest] = stats;
  const more = Math.min(strictness === "strict" ? 3 : 2, rest.length);
  return [
    { type: "and", filters: [{ id: top.id }] },
    {
      type: "count",
      value: { min: more },
      filters: rest.map((stat) => ({ id: stat.id })),
    },
  ];
}

export function guideUpgradeQuery(
  search: GuideUpgradeSearch,
  strictness: UpgradeStrictness = "loose",
) {
  if (search.uniqueName) {
    return uniqueQuery(search.uniqueName, search.category);
  }

  const stats = topUpgradeStats(search.stats);
  const level =
    search.level && Number.isFinite(search.level) && search.level > 0
      ? search.level
      : undefined;
  return {
    query: {
      status: { option: "securable" },
      ...(search.baseType ? { type: search.baseType } : {}),
      stats: statGroups(stats, strictness),
      filters: {
        type_filters: {
          filters: {
            ...(search.category
              ? { category: { option: search.category } }
              : {}),
            rarity: { option: "nonunique" },
          },
        },
        req_filters: level ? { filters: { lvl: { max: level } } } : undefined,
      },
    },
    sort: { price: "asc" },
  };
}

function uniqueQuery(name: string, category: string | undefined) {
  return {
    query: {
      status: { option: "securable" },
      name,
      stats: [{ type: "and", filters: [] }],
      filters: {
        type_filters: {
          filters: {
            ...(category ? { category: { option: category } } : {}),
            rarity: { option: "unique" },
          },
        },
        req_filters: undefined,
      },
    },
    sort: { price: "asc" },
  };
}

/**
 * Só o anúncio de um vendedor: mesmo tipo de peça e mesmo nível de item. Serve para o
 * jogador comprar no site oficial com um clique; o app não viaja nem compra por ele.
 */
export function listingQuery(listing: {
  category?: string;
  account: string;
  itemLevel?: number;
}) {
  const { category, account, itemLevel } = listing;
  return {
    query: {
      status: { option: "securable" },
      stats: [{ type: "and", filters: [] }],
      filters: {
        type_filters: {
          filters: {
            ...(category ? { category: { option: category } } : {}),
            ...(itemLevel ? { ilvl: { min: itemLevel, max: itemLevel } } : {}),
          },
        },
        trade_filters: { filters: { account: { input: account } } },
      },
    },
    sort: { price: "asc" },
  };
}
