import { shallowRef } from "vue";
import { useLeagues } from "../../adapters/ee2/leagues";
import {
  rankUniques,
  type MarketSnapshot,
  type UniqueRanking,
} from "../../core/uniques/ranking";
import { loadUniqueMarket } from "../../adapters/ext-data/load-unique-market";
import {
  liveUniquePrice,
  uniqueCatalog,
  type UniqueCatalog,
} from "../../adapters/ee2-data/known-uniques";

const snapshot = shallowRef<MarketSnapshot | null>(null);
const ranking = shallowRef<UniqueRanking | null>(null);
const catalog = shallowRef<UniqueCatalog | null>(null);
const error = shallowRef<string | null>(null);
/** O preço ao vivo só vale se a liga do EE2 é a do retrato. */
const usesLive = shallowRef(false);

/**
 * Ranking de únicos compartilhado entre o widget e o price check. `refresh` refaz
 * a conta com os preços ao vivo do momento; o retrato embutido é lido uma vez.
 */
export function useUniqueRanking() {
  async function refresh() {
    const loaded = await loadUniqueMarket();

    if (loaded.isErr()) {
      error.value = loaded.error;
      return;
    }

    error.value = null;
    snapshot.value = loaded.value;
    catalog.value ??= uniqueCatalog();
    usesLive.value = useLeagues().selectedId.value === loaded.value.league;
    ranking.value = rankUniques(
      loaded.value,
      catalog.value.known,
      undefined,
      usesLive.value ? liveUniquePrice : undefined,
    );
  }

  function localName(name: string): string {
    return catalog.value?.localName.get(name) ?? name;
  }

  return { snapshot, ranking, catalog, error, usesLive, refresh, localName };
}
