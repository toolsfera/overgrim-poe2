import { computed, ref } from "vue";
import { AppConfig } from "../../../adapters/ee2/config";
import { loadExchangeHour } from "../../../adapters/host/public-market";
import type { ExchangeHour } from "../../../core/tools/public-market";

/** As últimas horas do câmbio oficial na liga escolhida. Quem usa decide quando carregar. */
export function useExchangeMarket(label: (id: string) => string) {
  const league = computed(() => AppConfig().leagueId ?? "");
  const hours = ref<ExchangeHour[]>([]);
  const busy = ref(false);
  const error = ref("");
  const updatedAt = ref(0);

  const markets = computed(() =>
    hours.value.flatMap((hour) =>
      hour.markets.filter((market) => market.league === league.value),
    ),
  );
  const currencies = computed(() =>
    [...new Set(markets.value.flatMap((market) => market.market_pair))].sort(
      (left, right) => label(left).localeCompare(label(right)),
    ),
  );
  const newestHour = computed(() => hours.value[0]?.hour);

  async function refresh() {
    if (busy.value) {
      return;
    }

    busy.value = true;
    error.value = "";
    const currentHour = Math.floor(Date.now() / 3_600_000) * 3600;
    const loaded: ExchangeHour[] = [];
    let failure: unknown;

    for (let offset = 1; offset <= 6; offset++) {
      try {
        loaded.push(await loadExchangeHour(currentHour - offset * 3600));
        hours.value = [...loaded];
      } catch (cause) {
        failure = cause;

        if (!loaded.length) {
          break;
        }
      }
    }

    if (failure) {
      error.value = String(failure);
    }

    if (loaded.length) {
      updatedAt.value = Date.now();
    }

    busy.value = false;
  }

  return {
    league,
    hours,
    busy,
    error,
    updatedAt,
    markets,
    currencies,
    newestHour,
    refresh,
  };
}
