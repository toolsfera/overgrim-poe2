import { computed, onMounted } from "vue";
import type { PricingResult } from "../../adapters/ee2/trade";
import { tradeLineRef } from "../../adapters/ee2-data/trade-stat-ref";
import {
  guideUpgradeQuery,
  listingQuery,
} from "../../core/build-checker/guide-upgrade";
import { useExtI18n } from "../i18n";
import { useTradeSearch } from "../trade/use-trade-search";
import type { useUpgradeCriteria } from "./use-upgrade-criteria";

export interface ResultRow {
  id: string;
  name: string;
  icon?: string;
  amount: number;
  currency: string;
  itemLevel?: number;
  indexedAt: number;
  /** Mods do anúncio com a ref do EE2 (pelo id do trade), para as regras da build. */
  mods: Array<{ text: string; ref?: string }>;
  meta: string[];
  /** O site do trade só com este anúncio, para comprar por lá. */
  buyUrl?: string;
  /** Código da viagem ao refúgio; só vem com o jogador logado no trade. */
  hideoutToken?: string;
}

/** A busca no trade pelos critérios do upgrade; `auto` já busca ao abrir. */
export function useUpgradeTrade(
  criteria: ReturnType<typeof useUpgradeCriteria>,
  auto: () => boolean,
) {
  const { t } = useExtI18n();

  const {
    league,
    loading,
    loadingMore,
    error,
    total,
    used,
    rows: results,
    pending: pendingIds,
    signedIn,
    siteFor,
    tradeUrl,
    search,
    loadMore,
  } = useTradeSearch(
    () =>
      criteria.steps.value.map((step) =>
        guideUpgradeQuery(criteria.searchInput.value, step),
      ),
    rowOf,
  );
  /** Exigência da busca que trouxe resultado. */
  const usedStep = computed(() =>
    used.value === undefined ? undefined : criteria.steps.value[used.value],
  );
  onMounted(() => {
    if (auto()) {
      search().catch(() => undefined);
    }
  });

  function rowOf(result: PricingResult): ResultRow {
    const display = result.displayItem;
    const mods = [
      ...(display?.implicitMods ?? []),
      ...(display?.fracturedMods ?? []),
      ...(display?.explicitMods ?? []),
      ...(display?.desecratedMods ?? []),
    ].map((line) => ({
      text: line.text,
      ref: tradeLineRef(line.hash, line.text),
    }));
    return {
      id: result.id,
      name: display?.title.join(" ") ?? "?",
      icon: display?.icon?.url,
      amount: result.priceAmount,
      currency: result.priceCurrency,
      itemLevel: Number(result.itemLevel) || undefined,
      indexedAt: result.indexedAt,
      mods,
      hideoutToken: result.hideoutToken,
      buyUrl: result.accountName
        ? siteFor(
            listingQuery({
              category: criteria.category.value,
              account: result.accountName,
              itemLevel: Number(result.itemLevel) || undefined,
            }),
          )
        : undefined,
      meta: [
        result.itemLevel
          ? t("next_upgrade.item_level", { level: result.itemLevel })
          : "",
        result.relativeDate,
        result.accountName,
      ].filter(Boolean),
    };
  }

  return {
    league,
    loading,
    loadingMore,
    error,
    total,
    results,
    pendingIds,
    signedIn,
    tradeUrl,
    usedStep,
    search,
    loadMore,
  };
}
