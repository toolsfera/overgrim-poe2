<template>
  <AppView
    class="ext-gs"
    art="game-search"
    :title="t('game_search.name')"
    :intro="t('game_search.intro')"
  >
    <template v-if="blocks" #toolbar>
      <AppTabs
        v-model="tab"
        nav
        :tabs="sections"
        :label="t('game_search.name')"
      />
    </template>

    <AppCallout v-if="error" tone="bad">
      {{ t("game_search.load_error", [error]) }}
    </AppCallout>
    <AppCallout v-else-if="!blocks" :text="t('game_search.loading')" />

    <template v-if="blocks">
      <SavedGameSearches
        v-if="tab === 'saved'"
        :saved="gameSearch.saved"
        :hotkeys-enabled="gameSearch.hotkeysEnabled"
        @paste="paste"
        @copy="copy"
        @test="test"
        @edit="edit"
        @remove="remove"
        @hotkey="setHotkey"
        @toggle-hotkeys="toggleHotkeys"
        @build="tab = $event"
      />

      <WaystoneForm
        v-else-if="tab === 'waystone'"
        :way="way"
        :properties="properties"
        :dangers="dangers"
        :danger-groups="dangerGroups"
        :excluded-count="excludedCount"
        @exclude-strong="excludeStrong"
        @toggle-exclude="toggleExclude"
      />

      <template v-else-if="tab === 'vendor'">
        <AppCallout :text="t('game_search.vendor_hint')" />
        <AppTopicBand
          v-for="group in vendorGroups"
          :key="group.id"
          :title="t(`game_search.vendor_groups.${group.id}`)"
        >
          <div class="ext-gs__options">
            <SearchOptionRow
              v-for="row in group.rows"
              :key="row.id"
              v-model:on="vendor.rows[row.id].on"
              v-model:min="vendor.rows[row.id].min"
              :label="row.label"
              :percent="row.percent"
            />
          </div>
        </AppTopicBand>
        <AppTopicBand :title="t('game_search.mode.label')">
          <AppTabs
            v-model="vendor.mode"
            :tabs="modeChoices"
            :label="t('game_search.mode.label')"
          />
        </AppTopicBand>
      </template>

      <SearchBuilder
        v-else-if="tab === 'builder'"
        v-model:terms="builderTerms"
      />

      <!-- Escondido em vez de removido: o item colado continua lá ao voltar. -->
      <SearchTester v-show="tab === 'tester'" v-model:search="testerSearch" />

      <AppCallout :text="t('game_search.language_note')" />
    </template>

    <template v-if="blocks && result !== undefined" #footer>
      <SearchResult
        :key="tab"
        :text="result"
        :limit="blocks.maxLength"
        :name="tab === 'builder' ? editingName : ''"
        @save="save"
        @test="test"
      />
    </template>
  </AppView>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from "vue";
import type { SearchBlocks } from "../../core/search/search-blocks";
import {
  removeGameSearch,
  saveGameSearch,
  setGameSearchHotkey,
  type SavedGameSearch,
} from "../../core/search/saved-searches";
import type { GameSearchPlace } from "@ipc/ext/addon-settings";
import type { BuilderTerm } from "../../core/search/builder";
import { builderText } from "./builder-text";
import { loadSearchBlocks } from "../../adapters/ext-data/load-crafting-data";
import { pasteInGameSearch } from "../../adapters/host/game-search";
import { useExtI18n } from "../i18n";
import { offerUndo, showToast } from "../toast/toast-store";
import { useGameSearches } from "../composables/use-game-searches";
import SavedGameSearches from "./SavedGameSearches.vue";
import SearchBuilder from "./SearchBuilder.vue";
import SearchOptionRow from "./SearchOptionRow.vue";
import SearchResult from "./SearchResult.vue";
import SearchTester from "./SearchTester.vue";
import WaystoneForm from "./WaystoneForm.vue";
import { useVendorSearch } from "./use-vendor-search";
import { useWaystoneSearch } from "./use-waystone-search";
import { AppTopicBand, AppCallout, AppTabs, AppView } from "../components";

type Section = "saved" | "waystone" | "vendor" | "builder" | "tester";

/**
 * Gerador de busca do jogo: monta o texto da caixa de busca da stash e do
 * vendedor a partir dos textos do jogo no idioma dos dados do EE2. Pedras-guia
 * usam as escolhas de build do avaliador para sugerir o que excluir.
 */
export default defineComponent({
  name: "ExtGameSearchPanel",
  components: {
    AppView,
    AppTopicBand,
    AppCallout,
    AppTabs,
    SavedGameSearches,
    SearchBuilder,
    SearchOptionRow,
    SearchResult,
    SearchTester,
    WaystoneForm,
  },
  setup() {
    const { t } = useExtI18n();
    const blocks = ref<SearchBlocks | null>(null);
    const error = ref<string | null>(null);

    const {
      way,
      properties,
      dangers,
      dangerGroups,
      excludeStrong,
      excludedCount,
      toggleExclude,
      waystoneSearch,
    } = useWaystoneSearch(blocks);
    const { vendor, vendorGroups, vendorSearch } = useVendorSearch(blocks);

    loadSearchBlocks()
      .then((result) =>
        result.match(
          (value) => {
            for (const property of value.waystone.properties) {
              way.props[property.id] = { on: false, min: property.min };
            }

            for (const block of value.vendor) {
              vendor.rows[block.id] = { on: false, min: block.min };
            }

            blocks.value = value;
          },
          (reason) => (error.value = reason),
        ),
      )
      .catch((failure: unknown) => (error.value = String(failure)));
    // Buscas salvas, montador e teste ---------------------------------------

    const { settings: gameSearch, update } = useGameSearches();
    const builderTerms = ref<BuilderTerm[]>([]);
    const editingName = ref("");
    const testerSearch = ref("");
    /** Quem já tem busca salva veio colar uma; quem não tem começa pelas pedras-guia. */
    const tab = ref<Section>(
      gameSearch.value.saved.length ? "saved" : "waystone",
    );
    const sections = computed(() => [
      {
        value: "saved",
        label: t("game_search.saved"),
        icon: "bookmark" as const,
        count: gameSearch.value.saved.length || undefined,
      },
      {
        value: "waystone",
        label: t("game_search.waystones"),
        icon: "map" as const,
      },
      {
        value: "vendor",
        label: t("game_search.vendor"),
        icon: "vendor" as const,
      },
      {
        value: "builder",
        label: t("game_search.builder.title"),
        icon: "craft" as const,
      },
      {
        value: "tester",
        label: t("game_search.tester.title"),
        icon: "test" as const,
      },
    ]);
    const modeChoices = computed(() =>
      (["all", "any"] as const).map((value) => ({
        value,
        label: t(`game_search.mode.${value}`),
      })),
    );

    /** O texto pronto da aba aberta; Salvas e Testar não montam nada. */
    const result = computed(() => {
      switch (tab.value) {
        case "waystone":
          return waystoneSearch.value;
        case "vendor":
          return vendorSearch.value;
        case "builder":
          return builderText(builderTerms.value);
        default:
          return undefined;
      }
    });

    function save(payload: { name: string; text: string }) {
      const place = tab.value as GameSearchPlace;
      const terms = place === "builder" ? builderTerms.value : undefined;
      update((settings) => ({
        ...settings,
        saved: saveGameSearch(settings.saved, { ...payload, place, terms }),
      }));
      showToast({
        summary: t("toast.search_saved"),
        detail: payload.name.trim(),
      });
    }

    function edit(entry: SavedGameSearch) {
      builderTerms.value = (entry.terms ?? []).map((t) => ({ ...t }));
      editingName.value = entry.name;
      tab.value = "builder";
    }

    function test(text: string) {
      testerSearch.value = text;
      tab.value = "tester";
    }

    return {
      t,
      blocks,
      error,
      way,
      vendor,
      properties,
      dangers,
      dangerGroups,
      excludeStrong,
      excludedCount,
      toggleExclude,
      vendorGroups,
      result,
      gameSearch,
      builderTerms,
      editingName,
      testerSearch,
      tab,
      sections,
      modeChoices,
      save,
      edit,
      test,
      remove(name: string) {
        const { saved } = gameSearch.value;
        update((settings) => ({
          ...settings,
          saved: removeGameSearch(settings.saved, name),
        }));
        offerUndo("search", () =>
          update((settings) => ({ ...settings, saved })),
        );
      },
      setHotkey: (name: string, hotkey: string | null) =>
        update((settings) => ({
          ...settings,
          saved: setGameSearchHotkey(settings.saved, name, hotkey),
        })),
      toggleHotkeys: () =>
        update((settings) => ({
          ...settings,
          hotkeysEnabled: !settings.hotkeysEnabled,
        })),
      paste: pasteInGameSearch,
      copy: (text: string) => {
        navigator.clipboard.writeText(text).catch(() => undefined);
      },
    };
  },
});
</script>

<style src="./search-options.css" scoped></style>
<style scoped>
.ext-gs {
  color: var(--ext-ink);
  font-size: 0.875rem;
}
</style>
