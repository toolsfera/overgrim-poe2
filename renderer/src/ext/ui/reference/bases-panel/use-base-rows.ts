import { computed, ref, type Ref } from "vue";
import { baseScore } from "../../../core/build-checker/guide-hints";
import {
  matchesSearch,
  searchHaystack,
  searchTerms,
} from "../../../core/crafting/guide-search";
import {
  sortBases,
  statColumns,
  type BaseItem,
  type BaseSortKey,
  type BaseStat,
} from "../../../core/reference/bases";
import type { CommunityCraftingBases } from "../../../core/reference/crafting-bases";
import {
  itemIcon,
  localItemName,
  tierModText,
} from "../../../adapters/ee2-data/crafting-text";
import { loadModTiers } from "../../../adapters/ext-data/load-crafting-data";
import { useExtI18n } from "../../i18n";
import { basesState as state } from "../bases-store";
import type { BaseComparison } from "./use-base-comparison";
import type { BaseFormat } from "./use-base-format";

/** Colunas em que menor é melhor (o destaque vai para o menor valor). */
const LOWER_IS_BETTER = new Set<BaseStat>(["movement", "reload"]);
/** Os números que se comparam pelo tamanho: levam uma barra embaixo. */
const BAR_STATS = new Set<BaseStat>([
  "dps",
  "armour",
  "evasion",
  "energyShield",
]);
/** Quantos números cabem na tabela da janela estreita. */
export const MAIN_COLUMNS = 1;

export interface BaseHeader {
  key: string;
  label: string;
  sortable: boolean;
  numeric?: boolean;
  hint?: string;
  /** Some na janela estreita: o número está na ficha. */
  extra?: boolean;
}

/** A lista filtrada e ordenada, as colunas dela e a ficha da linha escolhida. */
export function useBaseRows({
  shown,
  query,
  community,
  comparison: { current, mine },
  format: { number, format, requirements },
}: {
  shown: Ref<BaseItem[]>;
  query: Ref<string>;
  community: Ref<CommunityCraftingBases | undefined>;
  comparison: BaseComparison;
  format: BaseFormat;
}) {
  const { t } = useExtI18n();
  const modBases = ref<Set<string>>(new Set());
  loadModTiers()
    .then((result) =>
      result.map((data) => (modBases.value = new Set(Object.keys(data.bases)))),
    )
    // Sem os tiers, só some o atalho "Mods" de cada linha.
    .catch(() => undefined);

  const columns = computed(() => statColumns(shown.value));
  /** Melhor valor de cada coluna entre as bases mostradas. */
  const best = computed(() => {
    const out = new Map<BaseStat, number>();

    for (const stat of columns.value) {
      const values = shown.value
        .map((item) => item.stats[stat])
        .filter((value): value is number => value !== undefined);

      if (values.length > 1) {
        out.set(
          stat,
          LOWER_IS_BETTER.has(stat) ? Math.min(...values) : Math.max(...values),
        );
      }
    }

    return out;
  });

  /** Diferença do número que importa (DPS ou defesa) contra a base vestida. */
  const currentScore = computed(() =>
    current.value ? baseScore(current.value) : undefined,
  );
  /** Anel e amuleto só têm o implícito para comparar; nas outras ele fica na ficha. */
  const showImplicit = computed(() => columns.value.length < 2);
  const hasDiff = computed(() => currentScore.value !== undefined);

  function diffOf(base: BaseItem): { diff: number; diffText: string } {
    const score = baseScore(base);

    if (!currentScore.value || score === undefined) {
      return { diff: 0, diffText: "–" };
    }

    const diff = Math.round((score / currentScore.value - 1) * 100);

    if (base.name === current.value?.name) {
      return { diff: 0, diffText: "–" };
    }

    return {
      diff,
      diffText: `${diff > 0 ? "+" : diff < 0 ? "−" : ""}${Math.abs(diff)}%`,
    };
  }

  const terms = computed(() => searchTerms(query.value));
  const rows = computed(() => {
    const label = (item: BaseItem) => localItemName(item.name);
    return sortBases(shown.value, state.sort, state.direction, label)
      .map((base) => {
        const implicits = [...base.implicits, ...base.buffs].map(tierModText);
        const name = label(base);
        return {
          base,
          label: name,
          icon: itemIcon(base.name),
          requirements: requirements(base),
          values: Object.fromEntries(
            columns.value.map((column) => [column, format(column, base)]),
          ) as Record<BaseStat, string>,
          best: columns.value.filter(
            (column) =>
              base.stats[column] !== undefined &&
              best.value.get(column) === base.stats[column],
          ),
          fill: Object.fromEntries(
            columns.value
              .filter(
                (column) => BAR_STATS.has(column) && best.value.get(column),
              )
              .map((column) => [
                column,
                (base.stats[column] ?? 0) / best.value.get(column)!,
              ]),
          ) as Partial<Record<BaseStat, number>>,
          implicits,
          hasMods: modBases.value.has(base.name),
          craftingPriority: community.value?.ranks.get(base.name),
          tag:
            current.value?.name === base.name
              ? ("current" as const)
              : base.name === mine.value?.next?.ref
                ? ("better" as const)
                : null,
          ...diffOf(base),
          haystack: searchHaystack([
            name,
            base.name,
            base.subType ?? "",
            ...base.implicits,
            ...implicits.map((implicit) => implicit.text),
          ]),
        };
      })
      .filter((row) => matchesSearch(row.haystack, terms.value));
  });

  /** A linha clicada; sem clique, a próxima base da pessoa, a que ela usa ou a primeira. */
  const opened = ref("");
  const open = ref(false);

  function pick(name: string) {
    opened.value = name;
    open.value = true;
  }

  const detail = computed(() => {
    const row =
      rows.value.find((row) => row.base.name === opened.value) ??
      rows.value.find((row) => row.base.name === mine.value?.next?.ref) ??
      rows.value.find((row) => row.tag === "current") ??
      rows.value[0];

    if (!row) {
      return undefined;
    }

    const yours =
      current.value && current.value.name !== row.base.name
        ? current.value
        : undefined;
    return {
      ...row,
      yours: Boolean(yours),
      lines: columns.value
        .filter(
          (stat) =>
            row.base.stats[stat] !== undefined ||
            yours?.stats[stat] !== undefined,
        )
        .map((stat) => {
          const diff = (row.base.stats[stat] ?? 0) - (yours?.stats[stat] ?? 0);
          return {
            stat,
            value: row.values[stat],
            yours: yours ? format(stat, yours) : "",
            change: diff
              ? `${diff > 0 ? "+" : "−"}${number(Math.abs(diff))}`
              : t("reference.bases.same"),
            sign: yours
              ? Math.sign(LOWER_IS_BETTER.has(stat) ? -diff : diff)
              : 0,
          };
        }),
    };
  });

  const headers = computed((): BaseHeader[] => [
    { key: "name", label: t("reference.bases.base"), sortable: true },
    {
      key: "level",
      label: t("reference.bases.level"),
      sortable: true,
      numeric: true,
    },
    {
      key: "req",
      label: t("reference.bases.requires"),
      sortable: false,
      extra: true,
    },
    ...columns.value.map((column, i) => ({
      key: column,
      extra: i >= MAIN_COLUMNS || undefined,
      label: t(`reference.bases.stat.${column}`),
      hint:
        column === "movement" ? t("reference.bases.movement_hint") : undefined,
      sortable: true,
      numeric: true,
    })),
    ...(hasDiff.value
      ? [
          {
            key: "diff",
            label: t("reference.bases.diff"),
            hint: t("reference.bases.diff_hint"),
            sortable: false,
            numeric: true,
          },
        ]
      : []),
    ...(showImplicit.value
      ? [
          {
            key: "implicit",
            label: t("reference.bases.implicit"),
            sortable: false,
          },
        ]
      : []),
    { key: "act", label: "", sortable: false },
  ]);

  function sortBy(key: string) {
    const sortKey = key as BaseSortKey;

    if (state.sort === sortKey) {
      state.direction = state.direction === "asc" ? "desc" : "asc";
    } else {
      state.sort = sortKey;
      // Números começam do maior; nível e nome, do menor.
      state.direction =
        sortKey === "level" || sortKey === "name" ? "asc" : "desc";
    }
  }

  return {
    columns,
    headers,
    rows,
    showImplicit,
    hasDiff,
    opened,
    open,
    pick,
    detail,
    sortBy,
  };
}

type BaseRows = ReturnType<typeof useBaseRows>;
export type BaseRow = BaseRows["rows"]["value"][number];
export type BaseDetail = NonNullable<BaseRows["detail"]["value"]>;
