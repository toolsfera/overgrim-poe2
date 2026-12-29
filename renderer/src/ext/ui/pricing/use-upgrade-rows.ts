import { computed, type Ref } from "vue";
import type { ItemCategory } from "@/parser";
import { listingDivines } from "../../adapters/ee2-data/listing-value";
import { fitWeight } from "../../core/build-checker/build-fit";
import { useFitBuild } from "../build-checker/use-fit-build";
import { useSort } from "../composables/sort";
import { useExtI18n } from "../i18n";
import type { ResultRow } from "./use-upgrade-trade";

/** Os anúncios com o motivo de cada mod, na ordem que o jogador escolheu. */
export function useUpgradeRows(
  results: Readonly<Ref<ResultRow[] | null>>,
  category: () => ItemCategory | undefined,
) {
  const { t } = useExtI18n();

  /** Mesmas regras do Ctrl+E: prioridade do guia, lacunas da build, nível de gemas. */
  const { reasonsFor } = useFitBuild(() => category());

  /** Os mods que servem primeiro, com o motivo; os sem uso ficam apagados. */
  const shown = computed(() =>
    (results.value ?? []).map((row) => {
      const mods = row.mods
        .map((mod) => ({
          text: mod.text,
          reasons: mod.ref ? reasonsFor(mod.text, [mod.ref]) : [],
        }))
        .sort(
          (left, right) =>
            Number(right.reasons.length > 0) - Number(left.reasons.length > 0),
        );
      const fit = mods.reduce((sum, mod) => sum + fitWeight(mod.reasons), 0);
      const divines = listingDivines(row.amount, row.currency);
      return {
        ...row,
        mods,
        useful: mods.filter((mod) => mod.reasons.length).length,
        fit,
        divines,
        value: divines && fit ? fit / divines : undefined,
      };
    }),
  );

  const { sort, sorted, sortBy } = useSort(
    shown,
    {
      price: { value: (row) => row.divines },
      fit: { value: (row) => row.fit, first: "desc" },
      value: { value: (row) => row.value, first: "desc" },
      level: { value: (row) => row.itemLevel, first: "desc" },
      listed: { value: (row) => row.indexedAt, first: "desc" },
    },
    { key: "price", direction: "asc" },
  );
  const sortOptions = computed(() =>
    (["price", "fit", "value", "level", "listed"] as const).map((key) => ({
      key,
      label: t(`next_upgrade.sort.${key}`),
      hint: t(`next_upgrade.sort_hint.${key}`),
    })),
  );

  return { sort, sorted, sortBy, sortOptions };
}

export type UpgradeRow = ReturnType<
  typeof useUpgradeRows
>["sorted"]["value"][number];
