import { computed, type Ref } from "vue";
import { listingDivines } from "../../adapters/ee2-data/listing-value";
import type {
  ListingMod,
  listingTable,
} from "../../core/trade/listing-columns";
import { useSort, type SortColumn } from "../composables/sort";

export interface Listing {
  id: string;
  stack: number;
  level?: string;
  icon?: string;
  amount: number;
  currency: string;
  seller: string;
  listed: string;
  hideoutToken?: string;
  mods: ListingMod[];
  /** O site só com este vendedor, para comprar por lá. */
  buyUrl?: string;
}

/** A ordem dos anúncios pelo título clicado: preço ou uma das colunas de mod. */
export function useListingSort(
  rows: Readonly<Ref<Listing[] | null>>,
  table: Readonly<Ref<ReturnType<typeof listingTable>>>,
) {
  const view = computed(() =>
    (rows.value ?? []).map((row, i) => ({ ...row, ...table.value.rows[i] })),
  );
  type Row = (typeof view.value)[number];
  const modKeys = ["mod0", "mod1", "mod2", "mod3", "mod4"] as const;
  const modColumn = (i: number): SortColumn<Row> => ({
    value: (row) => row.cells[i]?.value,
    first: table.value.columns[i]?.better === -1 ? "asc" : "desc",
  });
  /** Sem escolha, fica a ordem do trade: do mais barato. */
  const { sort, sorted, sortBy, ariaSort } = useSort(
    view,
    {
      price: { value: (row: Row) => listingDivines(row.amount, row.currency) },
      get mod0() {
        return modColumn(0);
      },
      get mod1() {
        return modColumn(1);
      },
      get mod2() {
        return modColumn(2);
      },
      get mod3() {
        return modColumn(3);
      },
      get mod4() {
        return modColumn(4);
      },
    },
    { key: "", direction: "asc" },
  );

  return { modKeys, sort, sorted, sortBy, ariaSort };
}
