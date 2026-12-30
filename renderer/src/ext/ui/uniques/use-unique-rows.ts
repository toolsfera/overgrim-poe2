import { computed, watch, type Ref } from "vue";
import type { RankedUnique } from "../../core/uniques/ranking";
import { formatNumber, useExtI18n } from "../i18n";
import { formatChange, formatUniquePrice } from "./format";
import { localBaseName } from "../../adapters/ee2-data/known-uniques";
import { useSort } from "../composables/sort";
import type { UniqueRow } from "./UniqueDetail.vue";
import { useUniqueFit } from "./use-unique-fit";
import { fold, type useUniqueMods } from "./use-unique-mods";
import type { useUniqueRanking } from "./use-unique-ranking";

/** "Subindo": alta de verdade, com anúncios bastantes para o preço significar algo. */
const RISING = 10;
const GUIDE_WEIGHT = 100;
export type UniqueView = "all" | "build" | "rising";
type Ranking = ReturnType<typeof useUniqueRanking>;

/** A lista da tabela: o que passa nos filtros, na ordem escolhida e já escrito. */
export function useUniqueRows({
  snapshot,
  ranking,
  catalog,
  localName,
  uniqueMods,
  modsOf,
  view,
  tier,
  query,
  category,
  limit,
}: Pick<Ranking, "snapshot" | "ranking" | "catalog" | "localName"> &
  ReturnType<typeof useUniqueMods> & {
    view: Ref<UniqueView>;
    tier: Ref<string | null>;
    query: Ref<string>;
    category: () => string | null;
    limit: Ref<number>;
  }) {
  const { t, locale } = useExtI18n();
  const fitOf = useUniqueFit(uniqueMods);

  const fits = computed(
    () =>
      new Map(
        (ranking.value?.ranked ?? []).map((unique) => [
          unique.name,
          fitOf(unique.name, unique.reference.base),
        ]),
      ),
  );
  const inView = (unique: RankedUnique) => {
    if (view.value === "build") {
      return fits.value.get(unique.name)?.fits ?? false;
    }

    if (view.value === "rising") {
      return (unique.reference.change7d ?? 0) >= RISING && !unique.thin;
    }

    return true;
  };
  const filtered = computed(() => {
    const list = (ranking.value?.ranked ?? []).filter(inView);
    const wanted = category();
    const needle = fold(query.value.trim());
    return list.filter(
      (unique) =>
        (!wanted || unique.category === wanted) &&
        (!tier.value || unique.tier === tier.value) &&
        (!needle ||
          fold(unique.name).includes(needle) ||
          fold(localName(unique.name)).includes(needle) ||
          (modsOf(unique.name)?.haystack.includes(needle) ?? false)),
    );
  });

  const { sort, sorted, sortBy, ariaSort } = useSort(
    filtered,
    {
      tier: { value: (unique) => unique.rank },
      fit: { value: (unique) => fitScore(unique.name), first: "desc" },
      name: { value: (unique) => localName(unique.name) },
      price: { value: (unique) => unique.divine, first: "desc" },
      listings: { value: (unique) => unique.listings, first: "desc" },
      trend: { value: (unique) => unique.reference.change7d, first: "desc" },
    },
    { key: "tier", direction: "asc" },
  );

  /** Os que o guia usa valem mais que qualquer coincidência de mods. */
  function fitScore(name: string): number {
    const fit = fits.value.get(name);

    if (!fit) {
      return 0;
    }

    return (
      fit.matches.length +
      (fit.worn ? GUIDE_WEIGHT : 0) +
      (fit.guideFrom === undefined ? 0 : GUIDE_WEIGHT)
    );
  }

  // Cada visão tem a ordem que responde à pergunta dela.
  watch(view, (value) => {
    sort.key =
      value === "build" ? "fit" : value === "rising" ? "trend" : "tier";
    sort.direction = value === "all" ? "asc" : "desc";
  });

  const rows = computed((): UniqueRow[] => {
    const rates = snapshot.value?.rates ?? {};
    const lang = locale.value;
    return sorted.value.slice(0, limit.value).map((unique) => {
      const change = unique.reference.change7d;
      const others = unique.others.map(
        (other) =>
          `${localBaseName(other.base)}${other.corrupted ? ` (${t("uniques.corrupted")})` : ""}: ${formatUniquePrice(other.divine, rates, t, lang)}`,
      );
      return {
        rank: unique.rank,
        name: unique.name,
        tier: unique.tier,
        label: localName(unique.name),
        base: localBaseName(unique.reference.base),
        icon: catalog.value?.icon.get(unique.name),
        mods: modsOf(unique.name),
        divine: unique.divine,
        fit: fits.value.get(unique.name)!,
        listings: formatNumber(unique.listings, lang),
        thin: unique.thin,
        trend:
          change === undefined
            ? t("uniques.no_trend")
            : formatChange(change, lang),
        trendSign:
          change === undefined || Math.round(change) === 0
            ? "flat"
            : change > 0
              ? "up"
              : "down",
        othersText: others.length
          ? t("uniques.others", [others.join("; ")])
          : undefined,
      };
    });
  });

  const unpriced = computed(() =>
    (ranking.value?.unpriced ?? [])
      .map((unique) => localName(unique.name))
      .sort((left, right) => left.localeCompare(right)),
  );

  return { filtered, sort, sortBy, ariaSort, rows, unpriced };
}
