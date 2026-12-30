import { computed, ref, shallowRef, watch, type Ref } from "vue";
import { AppConfig, poeWebApi } from "../../adapters/ee2/config";
import {
  requestResults,
  requestTradeResultList,
  type PricingResult,
} from "../../adapters/ee2/trade";
import { useExtI18n } from "../i18n";
import { loginRevision, tradeSignedIn } from "../pricing/hideout-travel";

type TradeBody = Parameters<typeof requestTradeResultList>[0];

/** O trade entrega no máximo 10 anúncios por pedido. */
const PAGE = 10;

/**
 * Uma busca no trade feita de dentro do overlay, sempre por clique do jogador. `queries` vai da mais
 * exigente à mais solta: para na primeira que traz algo. Nada aqui repete ou agenda pedidos.
 */
export function useTradeSearch<T>(
  queries: () => readonly object[],
  toRow: (result: PricingResult) => T,
) {
  const { t } = useExtI18n();
  const league = computed(() => AppConfig().leagueId);
  const loading = ref(false);
  const loadingMore = ref(false);
  const error = ref("");
  const total = ref(0);
  const queryId = ref<string>();
  /** Qual das buscas trouxe resultado. */
  const used = ref<number>();
  const rows = shallowRef<T[] | null>(null) as Ref<T[] | null>;
  /** Anúncios achados e ainda não carregados. */
  const pending = ref<string[]>([]);
  /** O trade só manda o código da viagem para quem está logado. */
  const signedIn = ref(false);
  /** Trocou de busca no meio: a resposta velha não entra na tela. */
  let run = 0;

  const siteUrl = computed(() =>
    league.value
      ? `https://${poeWebApi()}/trade2/search/poe2/${encodeURIComponent(league.value)}`
      : undefined,
  );
  /** A mesma busca no site oficial. */
  const tradeUrl = computed(() => {
    if (!siteUrl.value) {
      return undefined;
    }

    if (queryId.value) {
      return `${siteUrl.value}/${queryId.value}`;
    }

    const query = queries()[used.value ?? 0];
    return query ? siteFor(query) : siteUrl.value;
  });
  const siteFor = (query: object) =>
    siteUrl.value &&
    `${siteUrl.value}?q=${encodeURIComponent(JSON.stringify(query))}`;

  /** As falhas comuns do trade, no idioma da tela: quanto esperar, ou que falta entrar na conta. */
  function message(entry: unknown): string {
    const text = entry instanceof Error ? entry.message : String(entry);

    if (/unauthorized/i.test(text)) {
      tradeSignedIn.value = false;
      return t("trade_dialog.sign_in");
    }

    const wait = /Retry after (\d+)/i.exec(text)?.[1];
    return wait ? t("trade_dialog.wait", { n: wait }) : text;
  }

  async function nextPage(): Promise<T[]> {
    const ids = pending.value.slice(0, PAGE);

    if (!queryId.value || !ids.length) {
      return [];
    }

    const found = await requestResults(queryId.value, ids, {
      accountName: AppConfig().accountName,
    });
    pending.value = pending.value.slice(PAGE);
    signedIn.value ||= found.some((result) => result.hideoutToken);

    if (found.length) {
      tradeSignedIn.value = signedIn.value;
    }

    return found.map(toRow);
  }

  async function search() {
    if (!league.value || loading.value) {
      return;
    }

    const mine = ++run;
    loading.value = true;
    error.value = "";
    signedIn.value = false;

    try {
      let list: Awaited<ReturnType<typeof requestTradeResultList>> | undefined;

      for (const [index, query] of queries().entries()) {
        list = await requestTradeResultList(query as TradeBody, league.value);

        if (mine !== run) {
          return;
        }

        used.value = index;

        if (list.total > 0) {
          break;
        }
      }

      if (!list) {
        return;
      }

      queryId.value = list.id;
      total.value = list.total;
      pending.value = [...list.result];
      const first = await nextPage();

      if (mine === run) {
        rows.value = first;
      }
    } catch (failure) {
      if (mine === run) {
        error.value = message(failure);
      }
    } finally {
      if (mine === run) {
        loading.value = false;
      }
    }
  }

  async function loadMore() {
    if (loadingMore.value || loading.value) {
      return;
    }

    const mine = run;
    loadingMore.value = true;

    try {
      const more = await nextPage();

      if (mine === run) {
        rows.value = [...(rows.value ?? []), ...more];
      }
    } catch (failure) {
      error.value = message(failure);
    } finally {
      loadingMore.value = false;
    }
  }

  /** Outra coisa para buscar: esquece a lista de antes. */
  function reset() {
    run++;
    loading.value = false;
    error.value = "";
    rows.value = null;
    queryId.value = undefined;
    used.value = undefined;
    pending.value = [];
  }

  // Entrou no trade: busca de novo, agora com o código da viagem.
  watch(loginRevision, () => {
    if (rows.value) {
      search().catch(() => undefined);
    }
  });

  return {
    league,
    loading,
    loadingMore,
    error,
    total,
    used,
    rows,
    pending,
    signedIn,
    siteFor,
    tradeUrl,
    search,
    loadMore,
    reset,
  };
}
