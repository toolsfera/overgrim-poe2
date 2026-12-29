<template>
  <AppWidgetLayout class="ext-theme ext-gs">
    <template #header>
      <AppWindowBanner
        art="game-search"
        :title="t('game_search.name')"
        :intro="t('game_search.intro')"
      />
    </template>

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

      <template v-else-if="tab === 'waystone'">
        <AppTopicBand
          :title="t('game_search.way_has')"
          :note="t('game_search.way_has_note')"
        >
          <div class="ext-gs__options">
            <div class="ext-gs__tier" :data-on="way.tierOn">
              <AppCheckbox v-model="way.tierOn" class="ext-gs__tier-check">{{
                t("game_search.tier")
              }}</AppCheckbox>
              <AppInput
                v-model.number="way.tierMin"
                class="ext-gs__num"
                type="number"
                min="1"
                max="16"
                :aria-label="t('game_search.tier_min')"
                @input="way.tierOn = true"
              />
              <span>{{ t("game_search.to") }}</span>
              <AppInput
                v-model.number="way.tierMax"
                class="ext-gs__num"
                type="number"
                min="1"
                max="16"
                :aria-label="t('game_search.tier_max')"
                @input="way.tierOn = true"
              />
              <span class="ext-gs__unit" />
            </div>
            <SearchOptionRow
              v-for="p in properties"
              :key="p.id"
              v-model:on="way.props[p.id].on"
              v-model:min="way.props[p.id].min"
              :label="p.label ?? ''"
              percent
            />
          </div>
        </AppTopicBand>
        <AppTopicBand :title="t('game_search.corrupted.label')">
          <AppTabs
            v-model="way.corrupted"
            :tabs="corruptedChoices"
            :label="t('game_search.corrupted.label')"
          />
        </AppTopicBand>
        <AppTopicBand
          v-if="dangers.length"
          :title="t('game_search.exclude', [excludedCount, dangers.length])"
          :note="t('game_search.exclude_hint')"
        >
          <div class="ext-gs__actions">
            <AppButton
              small
              :label="t('game_search.exclude_strong')"
              @click="excludeStrong"
            />
            <AppButton
              small
              :disabled="!excludedCount"
              :label="t('game_search.exclude_none')"
              @click="way.exclude = []"
            />
          </div>
          <component
            :is="group.strong ? 'div' : 'AppCollapsible'"
            v-for="group in dangerGroups"
            :key="String(group.strong)"
            class="ext-gs__danger-group"
            v-bind="
              group.strong
                ? {}
                : {
                    open: false,
                    label: t('game_search.mild', [
                      group.excluded,
                      group.list.length,
                    ]),
                  }
            "
          >
            <ul class="ext-gs__list">
              <li v-for="d in group.list" :key="d.statRef">
                <AppCheckbox
                  :model-value="way.exclude.includes(d.statRef)"
                  @update:model-value="toggleExclude(d.statRef)"
                  ><span
                    >{{ d.text }}
                    <AppBadge
                      v-if="d.decision === 'deadly'"
                      tone="bad"
                      :label="t('game_search.deadly')" /></span
                ></AppCheckbox>
              </li>
            </ul>
          </component>
        </AppTopicBand>
      </template>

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
  </AppWidgetLayout>
</template>

<script lang="ts">
import { computed, defineComponent, reactive, ref, watch } from "vue";
import { cleanEffect } from "../../adapters/ee2-data/clean-text";
import { AppConfig } from "../../adapters/ee2/config";
import type { ItemCheckWidget } from "../../adapters/ee2/overlay";
import {
  buildSearch,
  propertyFragment,
  statFragment,
  tierFragment,
  type SearchMode,
} from "../../core/search/game-search";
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
import { buildDangerRules } from "../../core/waystone/evaluate-waystone";
import { selectActivePresets } from "../../core/waystone/settings";
import type { WaystonePreset } from "../../core/waystone/types";
import { loadSearchBlocks } from "../../adapters/ext-data/load-crafting-data";
import { loadWaystoneData } from "../../adapters/ext-data/load-waystone-data";
import { getWaystoneSettings } from "../../adapters/ee2-config/waystone-settings";
import {
  baseNameTemplate,
  clientLabel,
  statLine,
} from "../../adapters/ee2-data/search-text";
import { pasteInGameSearch } from "../../adapters/host/game-search";
import { useExtI18n } from "../i18n";
import { offerUndo, showToast } from "../toast/toast-store";
import { useGameSearches } from "../composables/use-game-searches";
import SavedGameSearches from "./SavedGameSearches.vue";
import SearchBuilder from "./SearchBuilder.vue";
import SearchOptionRow from "./SearchOptionRow.vue";
import SearchResult from "./SearchResult.vue";
import SearchTester from "./SearchTester.vue";
import {
  AppBadge,
  AppTopicBand,
  AppWindowBanner,
  AppButton,
  AppCheckbox,
  AppCollapsible,
  AppInput,
  AppCallout,
  AppTabs,
  AppWidgetLayout,
} from "../components";

type Corrupted = "any" | "yes" | "no";
type Section = "saved" | "waystone" | "vendor" | "builder" | "tester";

const VENDOR_GROUPS: Record<string, string[]> = {
  survive: ["life", "es", "mana", "spirit"],
  resistances: ["fireRes", "coldRes", "lightningRes", "chaosRes", "allRes"],
  damage: ["physical", "spellDamage", "attackSpeed", "castSpeed"],
  levels: ["spellLevels", "projectileLevels", "meleeLevels", "minionLevels"],
  other: ["movement", "rarity"],
};

/**
 * Gerador de busca do jogo: monta o texto da caixa de busca da stash e do
 * vendedor a partir dos textos do jogo no idioma dos dados do EE2. Pedras-guia
 * usam as escolhas de build do avaliador para sugerir o que excluir.
 */
export default defineComponent({
  name: "ExtGameSearchPanel",
  components: {
    AppWidgetLayout,
    AppCollapsible,
    AppBadge,
    AppTopicBand,
    AppWindowBanner,
    AppButton,
    AppCheckbox,
    AppInput,
    AppCallout,
    AppTabs,
    SavedGameSearches,
    SearchBuilder,
    SearchOptionRow,
    SearchResult,
    SearchTester,
  },
  setup() {
    const { t } = useExtI18n();
    const blocks = ref<SearchBlocks | null>(null);
    const presets = ref<WaystonePreset[]>([]);
    /** Todos os mods de pedra-guia conhecidos, para a exclusão não pegar outro mod. */
    const knownMods = ref<string[]>([]);
    const error = ref<string | null>(null);

    const way = reactive({
      tierOn: false,
      tierMin: 13,
      tierMax: 16,
      props: {} as Record<string, { on: boolean; min: number }>,
      corrupted: "any" as Corrupted,
      exclude: [] as string[],
    });
    const vendor = reactive({
      mode: "all" as SearchMode,
      rows: {} as Record<string, { on: boolean; min: number }>,
    });

    loadSearchBlocks()
      .then((r) =>
        r.match(
          (value) => {
            for (const p of value.waystone.properties) {
              way.props[p.id] = { on: false, min: p.min };
            }
            for (const v of value.vendor) {
              vendor.rows[v.id] = { on: false, min: v.min };
            }
            blocks.value = value;
          },
          (e) => (error.value = e),
        ),
      )
      .catch((e: unknown) => (error.value = String(e)));
    loadWaystoneData()
      .then((r) =>
        r.match(
          (data) => {
            presets.value = data.presets;
            knownMods.value = [
              ...data.presets.flatMap((p) => p.mods.map((m) => m.statRef)),
              ...Object.keys(data.weights.value.mods),
            ];
          },
          () => undefined,
        ),
      )
      .catch(() => undefined);

    // Pedras-guia ------------------------------------------------------------

    const labelOf = (key: string) => clientLabel(key)?.replace(/:\s*$/, "");
    const allLabels = computed(() =>
      blocks.value
        ? [
            ...blocks.value.waystone.properties.map((p) => p.label),
            ...blocks.value.waystone.otherLabels,
          ]
            .map((k) => clientLabel(k))
            .filter((l): l is string => Boolean(l))
        : [],
    );
    const properties = computed(() =>
      (blocks.value?.waystone.properties ?? []).map((p) => ({
        id: p.id,
        label: labelOf(p.label),
        raw: clientLabel(p.label),
      })),
    );

    /** Perigos da build atual (presets do avaliador e ajustes do jogador). */
    const dangers = computed(() => {
      const maps = AppConfig<ItemCheckWidget>("item-check")?.maps;
      if (!maps || !presets.value.length) return [];
      const settings = getWaystoneSettings(maps);
      const rules = buildDangerRules(
        selectActivePresets(presets.value, settings),
        settings.overrides,
      );
      const list = [...rules.entries()]
        .map(([statRef, rule]) => ({
          statRef,
          rule,
          text: statLine(statRef)?.text,
        }))
        .filter((d): d is typeof d & { text: string } => Boolean(d.text));
      const texts = [...new Set(knownMods.value)]
        .map((ref) => statLine(ref)?.text)
        .filter((x): x is string => Boolean(x));
      return list
        .map((d) => ({
          statRef: d.statRef,
          decision: d.rule.decision,
          text: cleanEffect(d.text).replace(/#/g, "X"),
          fragment: statFragment(d.text, [
            ...texts.filter((x) => x !== d.text),
            ...allLabels.value,
          ]),
          strong: d.rule.decision === "deadly" || d.rule.severity >= 2,
          severity: d.rule.decision === "deadly" ? 4 : d.rule.severity,
        }))
        .sort(
          (a, b) => b.severity - a.severity || a.text.localeCompare(b.text),
        );
    });

    function excludeStrong() {
      way.exclude = dangers.value.filter((d) => d.strong).map((d) => d.statRef);
    }
    // Marca os fatais e os avisos fortes quando a lista chega.
    watch(() => dangers.value.map((d) => d.statRef).join("\n"), excludeStrong, {
      immediate: true,
    });
    /** Os que valem a pena olhar ficam à vista; os leves, recolhidos. */
    const dangerGroups = computed(() =>
      [true, false]
        .map((strong) => {
          const list = dangers.value.filter((d) => d.strong === strong);
          return {
            strong,
            list,
            excluded: list.filter((d) => way.exclude.includes(d.statRef))
              .length,
          };
        })
        .filter((group) => group.list.length),
    );
    const excludedCount = computed(
      () => dangers.value.filter((d) => way.exclude.includes(d.statRef)).length,
    );
    function toggleExclude(statRef: string) {
      way.exclude = way.exclude.includes(statRef)
        ? way.exclude.filter((s) => s !== statRef)
        : [...way.exclude, statRef];
    }

    const waystoneSearch = computed(() => {
      const b = blocks.value;
      if (!b) return "";
      const include: string[] = [];
      if (way.tierOn) {
        const template = baseNameTemplate(b.waystone.baseName);
        const lo = Math.max(1, Math.min(way.tierMin || 1, way.tierMax || 16));
        const hi = Math.min(16, Math.max(way.tierMin || 1, way.tierMax || 16));
        if (template) include.push(tierFragment(template, lo, hi));
      }
      for (const p of properties.value) {
        const state = way.props[p.id];
        if (!state?.on || !p.raw) continue;
        include.push(
          propertyFragment(
            p.raw,
            allLabels.value.filter((l) => l !== p.raw),
            state.min || 0,
          ),
        );
      }
      const corrupted = clientLabel("CORRUPTED")?.toLowerCase();
      const extra =
        corrupted && way.corrupted !== "any"
          ? [`"${way.corrupted === "no" ? "!" : ""}${corrupted}"`]
          : [];
      return buildSearch({
        include,
        mode: "all",
        extra,
        exclude: dangers.value
          .filter((d) => way.exclude.includes(d.statRef))
          .map((d) => d.fragment),
      });
    });

    // Vendedor ----------------------------------------------------------------

    const vendorRows = computed(() => {
      const list = (blocks.value?.vendor ?? []).map((v) => ({
        id: v.id,
        line: statLine(v.ref),
      }));
      const texts = list.flatMap((r) =>
        r.line ? [r.line.text, ...r.line.negatives] : [],
      );
      return list.map((r) => {
        const text = r.line?.text ?? "";
        return {
          id: r.id,
          line: r.line,
          label: text.replace(/#/g, "X"),
          percent: text.includes("#%"),
          others: texts.filter((x) => x !== text),
        };
      });
    });

    /** Os mods pelo que fazem pela pessoa; o que os dados trouxerem de novo cai em "Outros". */
    const vendorGroups = computed(() => {
      const known = Object.values(VENDOR_GROUPS).flat();
      return Object.entries(VENDOR_GROUPS)
        .map(([id, ids]) => ({
          id,
          rows: vendorRows.value.filter(
            (row) =>
              ids.includes(row.id) ||
              (id === "other" && !known.includes(row.id)),
          ),
        }))
        .filter((group) => group.rows.length);
    });

    const vendorSearch = computed(() =>
      buildSearch({
        mode: vendor.mode,
        include: vendorRows.value
          .filter((r) => r.line && vendor.rows[r.id]?.on)
          .map((r) =>
            statFragment(r.line!.text, r.others, vendor.rows[r.id].min || 0),
          ),
      }),
    );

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
    const corruptedChoices = computed(() =>
      (["any", "yes", "no"] as const).map((value) => ({
        value,
        label: t(`game_search.corrupted.${value}`),
      })),
    );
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
      update((g) => ({
        ...g,
        saved: saveGameSearch(g.saved, { ...payload, place, terms }),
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
      corruptedChoices,
      modeChoices,
      save,
      edit,
      test,
      remove(name: string) {
        const { saved } = gameSearch.value;
        update((g) => ({ ...g, saved: removeGameSearch(g.saved, name) }));
        offerUndo("search", () => update((g) => ({ ...g, saved })));
      },
      setHotkey: (name: string, hotkey: string | null) =>
        update((g) => ({
          ...g,
          saved: setGameSearchHotkey(g.saved, name, hotkey),
        })),
      toggleHotkeys: () =>
        update((g) => ({ ...g, hotkeysEnabled: !g.hotkeysEnabled })),
      paste: pasteInGameSearch,
      copy: (text: string) => {
        navigator.clipboard.writeText(text).catch(() => undefined);
      },
    };
  },
});
</script>

<style scoped>
.ext-gs {
  padding: var(--ext-window-pad);
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  font-size: 0.875rem;
}
/* Colunas de cima para baixo: as linhas do mesmo assunto ficam juntas. */
.ext-gs__options {
  columns: 2 20rem;
  column-gap: var(--ext-space-4);
}
.ext-gs__options > * {
  margin-bottom: var(--ext-space-2);
}
.ext-gs__tier {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  padding: 0.125rem var(--ext-space-2);
  border-radius: var(--ext-radius);
  break-inside: avoid;
  color: var(--ext-muted);
}
.ext-gs__tier[data-on="true"] {
  background: var(--ext-selected);
  color: var(--ext-ink);
}
.ext-gs__tier-check {
  flex: 1;
}
.ext-gs__num {
  width: 4.25rem;
}
.ext-gs__unit {
  width: 0.875rem;
}
.ext-gs__list {
  margin: var(--ext-space-1) 0 0;
  padding: 0;
  list-style: none;
  columns: 2 20rem;
  column-gap: var(--ext-space-4);
}
.ext-gs__list li {
  break-inside: avoid;
  margin-bottom: var(--ext-space-2);
}
.ext-gs__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
</style>
