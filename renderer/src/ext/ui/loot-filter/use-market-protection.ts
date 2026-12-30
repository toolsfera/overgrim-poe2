import { computed, ref, watch } from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import { usePoeninja } from "../../adapters/ee2/prices";
import { pricedItems } from "../../adapters/ee2-data/priced-items";
import { toolStorageReady } from "../../adapters/host/tool-storage";
import {
  marketTargets,
  sameTargets,
} from "../../core/loot-filter/market-protection";
import {
  marketAlways,
  marketMinDivine,
  overrides,
  setMarketProtection,
} from "./loot-filter-store";

/** Um pedido por minuto basta: a fonte não muda antes disso. */
const REFRESH_REST_MS = 60_000;
const resting = ref(false);
const refreshFailed = ref(false);

/** Os preços da liga selecionada e a lista do que o filtro nunca esconde. */
export function useMarketProtection() {
  const ninja = usePoeninja();
  const league = computed(() => AppConfig()?.leagueId);
  const prices = computed(() => {
    const loaded = pricedItems();
    return loaded && loaded.league === league.value ? loaded : null;
  });
  const protection = computed(() => {
    const saved = overrides.value.marketProtection;
    return saved?.league === league.value ? saved : undefined;
  });
  const targets = computed(() =>
    marketTargets(
      prices.value?.items ?? [],
      marketMinDivine.value,
      protection.value,
    ),
  );

  async function refresh() {
    if (resting.value || ninja.isLoading.value) {
      return;
    }

    resting.value = true;
    setTimeout(() => (resting.value = false), REFRESH_REST_MS);
    const before = prices.value?.at;
    await ninja.refreshNow();
    refreshFailed.value = !prices.value || prices.value.at === before;
  }

  return {
    prices,
    protection,
    targets,
    refresh,
    resting,
    refreshFailed,
    refreshing: ninja.isLoading,
  };
}

/**
 * Mantém a lista em dia com os preços: item que passa do mínimo entra, item que despenca
 * sai. Montado uma vez, com o painel do filtro (mesmo escondido).
 */
export function followMarketPrices() {
  const { prices, protection, targets } = useMarketProtection();
  const ready = ref(false);
  // Gravar antes de ler o perfil apagaria as escolhas salvas.
  toolStorageReady("loot-filter").then(() => (ready.value = true));
  watch(
    [ready, marketAlways, prices, protection, targets],
    () => {
      if (!ready.value || !marketAlways.value || !prices.value) {
        return;
      }

      if (sameTargets(protection.value, targets.value)) {
        return;
      }

      setMarketProtection({
        league: prices.value.league,
        ...targets.value,
      });
    },
    { immediate: true },
  );
}
