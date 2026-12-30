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
        (ranking.value?.ranked ?? []).map((u) => [
          u.name,
          fitOf(u.name, u.reference.base),
        ]),
      ),
  );
  const inView = (u: RankedUnique) => {
    if (view.value === "build") return fits.value.get(u.name)?.fits ?? false;
    if (view.value === "rising") {
      return (u.reference.change7d ?? 0) >= RISING && !u.thin;
    }
    return true;
  };
  const filtered = computed(() => {
    const list = (ranking.value?.ranked ?? []).filter(inView);
    const wanted = category();
    const needle = fold(query.value.trim());
    return list.filter(
      (u) =>
        (!wanted || u.category === wanted) &&
        (!tier.value || u.tier === tier.value) &&
        (!needle ||
          fold(u.name).includes(needle) ||
          fold(localName(u.name)).includes(needle) ||
          (modsOf(u.name)?.haystack.includes(needle) ?? false)),
    );
  });

  const { sort, sorted, sortBy, ariaSort } = useSort(
    filtered,
    {
      tier: { value: (u) => u.rank },
      fit: { value: (u) => fitScore(u.name), first: "desc" },
      name: { value: (u) => localName(u.name) },
      price: { value: (u) => u.divine, first: "desc" },
      listings: { value: (u) => u.listings, first: "desc" },
      trend: { value: (u) => u.reference.change7d, first: "desc" },
    },
    { key: "tier", direction: "asc" },
  );
  /** Os que o guia usa valem mais que qualquer coincidência de mods. */
  function fitScore(name: string): number {
    const fit = fits.value.get(name);
    if (!fit) return 0;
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
    return sorted.value.slice(0, limit.value).map((u) => {
      const change = u.reference.change7d;
      const others = u.others.map(
        (o) =>
          `${localBaseName(o.base)}${o.corrupted ? ` (${t("uniques.corrupted")})` : ""}: ${formatUniquePrice(o.divine, rates, t, lang)}`,
      );
      return {
        rank: u.rank,
        name: u.name,
        tier: u.tier,
        label: localName(u.name),
        base: localBaseName(u.reference.base),
        icon: catalog.value?.icon.get(u.name),
        mods: modsOf(u.name),
        divine: u.divine,
        fit: fits.value.get(u.name)!,
        listings: formatNumber(u.listings, lang),
        thin: u.thin,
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
      .map((u) => localName(u.name))
      .sort((a, b) => a.localeCompare(b)),
  );

  return { filtered, sort, sortBy, ariaSort, rows, unpriced };
}
