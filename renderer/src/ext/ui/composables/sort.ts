import { computed, reactive, type Ref } from "vue";

export type SortDirection = "asc" | "desc";
export interface SortState<K extends string = string> {
  key: K;
  direction: SortDirection;
}
export type SortValue = string | number | boolean | null | undefined;

/** Um critério: o valor comparado e a direção que faz sentido no primeiro clique. */
export interface SortColumn<T> {
  value: (row: T) => SortValue;
  first?: SortDirection;
}

function isEmpty(value: SortValue): boolean {
  return (
    value === null ||
    value === undefined ||
    value === "" ||
    (typeof value === "number" && Number.isNaN(value))
  );
}

/**
 * Ordena sem mudar a lista original. Quem não tem o valor fica sempre no fim, nas duas
 * direções: "sem preço" não é o mais barato. Empate mantém a ordem que veio.
 */
export function sortRows<T>(
  rows: readonly T[],
  value: (row: T) => SortValue,
  direction: SortDirection,
  locale?: string,
): T[] {
  const sign = direction === "asc" ? 1 : -1;
  const text = new Intl.Collator(locale, { numeric: true });
  return rows
    .map((row, index) => ({ row, index, key: value(row) }))
    .sort((left, right) => {
      const emptyA = isEmpty(left.key);
      const emptyB = isEmpty(right.key);

      if (emptyA || emptyB) {
        return emptyA === emptyB ? left.index - right.index : emptyA ? 1 : -1;
      }

      const diff =
        typeof left.key === "string" && typeof right.key === "string"
          ? text.compare(left.key, right.key)
          : Number(left.key) - Number(right.key);
      return diff ? diff * sign : left.index - right.index;
    })
    .map(({ row }) => row);
}

/**
 * Critério novo começa pela direção natural dele; clicar de novo inverte. Com `reset`
 * (a lista tem uma ordem original), o terceiro clique volta a ela.
 */
export function nextSort<K extends string>(
  current: SortState<K | "">,
  key: K,
  first: SortDirection = "asc",
  reset = false,
): SortState<K | ""> {
  if (current.key !== key) {
    return { key, direction: first };
  }

  if (reset && current.direction !== first) {
    return { key: "", direction: "asc" };
  }

  return { key, direction: current.direction === "asc" ? "desc" : "asc" };
}

/**
 * Lista ordenável: guarda o critério e devolve as linhas prontas. O critério `""` é a
 * ordem original (a que o trade ou o guia mandou).
 */
export function useSort<T, K extends string>(
  rows: Readonly<Ref<readonly T[]>>,
  columns: Record<K, SortColumn<T>>,
  initial: SortState<NoInfer<K> | "">,
) {
  const state = reactive({ ...initial }) as SortState<K | "">;
  const sorted = computed(() => {
    const column = state.key ? columns[state.key as K] : undefined;
    return column
      ? sortRows(rows.value, column.value, state.direction)
      : [...rows.value];
  });

  function sortBy(key: K) {
    Object.assign(
      state,
      nextSort(state, key, columns[key].first, initial.key === ""),
    );
  }

  /** Valor de `aria-sort` do `<th>` da coluna. */
  function ariaSort(key: K) {
    if (state.key !== key) {
      return undefined;
    }

    return state.direction === "asc" ? "ascending" : "descending";
  }

  return { sort: state, sorted, sortBy, ariaSort };
}
