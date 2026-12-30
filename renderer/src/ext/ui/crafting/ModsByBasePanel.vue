<template>
  <AppView
    class="ext-mods"
    art="mods-by-base"
    :title="t('crafting.mods.name')"
    :intro="t('crafting.mods.intro')"
  >
    <template #notice>
      <GameDataStale />
    </template>

    <template v-if="data && !error" #toolbar>
      <GuideSearch v-model="query" guide="mods" :results="resultCount" />
      <ItemClassPicker
        :model-value="itemClass"
        :base="state.base"
        :classes="classes"
        @update:model-value="pickClass"
        @piece="pickPiece"
      />

      <!-- A peça e o nível do item: os dois decidem tudo o que vem embaixo. -->
      <div class="ext-filters">
        <AppTabs
          v-if="pools.length > 1"
          :model-value="poolKey"
          :tabs="poolTabs"
          :label="t('reference.bases.profile')"
          @update:model-value="pickPool"
        />
        <ItemLevelPicker
          v-model:item-level="state.itemLevel"
          :level-tabs="levelTabs"
          :level="level"
        />
      </div>
      <div class="ext-filters">
        <AppTabs
          :model-value="activeTheme"
          :tabs="themeTabs"
          :label="t('crafting.mods.theme_label')"
          @update:model-value="theme = $event"
        />
        <span class="ext-total">{{ headNote }}</span>
      </div>
    </template>

    <p v-if="error" class="ext-mods__error">
      {{ t("crafting.mods.load_error", [error]) }}
    </p>
    <template v-else-if="data">
      <AppEmptyState
        v-if="!resultCount && query.trim()"
        scene="craft"
        :headline="t('empty_state.search_headline')"
        :title="t('guides.no_results', [query.trim()])"
        :description="t('empty_state.search_description')"
      >
        <AppButton
          small
          variant="ghost"
          icon="close"
          :label="t('empty_state.clear_search')"
          @click="query = ''"
        />
      </AppEmptyState>
      <AppCatalogLayout v-else v-model:open="open">
        <ModColumns
          :columns="columns"
          :current="current"
          :searching="terms.length > 0"
          @pick="pick"
        />
        <template v-if="current" #sheet
          ><ModSheet :group="current" />
        </template>
      </AppCatalogLayout>
    </template>

    <template v-if="openWidget && data" #footer>
      <AppButton
        icon="table"
        :label="t('crafting.mods.open_bases')"
        @click="openBases"
      />
    </template>
  </AppView>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from "vue";
import type { ModTierData } from "../../core/crafting/mod-tiers";
import { loadModTiers } from "../../adapters/ext-data/load-crafting-data";
import { localItemName } from "../../adapters/ee2-data/crafting-text";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";
import GameDataStale from "../game-data/GameDataStale.vue";
import ItemClassPicker from "../reference/ItemClassPicker.vue";
import { showBases } from "../reference/bases-store";
import GuideSearch from "./GuideSearch.vue";
import ItemLevelPicker from "./ItemLevelPicker.vue";
import ModColumns from "./ModColumns.vue";
import ModSheet from "./ModSheet.vue";
import { useCatalog } from "../composables/use-catalog";
import { modsByBaseState as state } from "./mods-by-base-store";
import { useModColumns } from "./use-mod-columns";
import { useModPool } from "./use-mod-pool";
import {
  AppButton,
  AppCatalogLayout,
  AppEmptyState,
  AppTabs,
  AppView,
} from "../components";

/**
 * "Mods por base": o que pode sair numa peça. Escolhe-se a peça por ícone e o tipo de defesa, não
 * a base: bases do mesmo tipo aceitam os mesmos mods. O que o guia procura vem primeiro.
 */
export default defineComponent({
  name: "ExtModsByBasePanel",
  components: {
    AppView,
    GameDataStale,
    AppEmptyState,
    AppButton,
    AppCatalogLayout,
    AppTabs,
    GuideSearch,
    ItemClassPicker,
    ItemLevelPicker,
    ModColumns,
    ModSheet,
  },
  setup() {
    const { t } = useExtI18n();
    const data = ref<ModTierData | null>(null);
    const error = ref<string | null>(null);
    const query = ref("");

    loadModTiers()
      .then((result) =>
        result.match(
          (value) => {
            data.value = value;

            if (!value.bases[state.base]) {
              state.base =
                Object.keys(value.bases).find(
                  (key) => value.bases[key].type === "Boots",
                ) ??
                Object.keys(value.bases)[0] ??
                "";
            }
          },
          (reason) => (error.value = reason),
        ),
      )
      .catch((failure: unknown) => (error.value = String(failure)));

    const pool = useModPool(data);
    const mods = useModColumns(data, query, pool.itemClass);

    const { current, open, pick } = useCatalog(
      computed(() =>
        mods.columns.value.flatMap((column) => [
          ...column.groups,
          ...column.locked,
        ]),
      ),
      (group) => `${group.side}:${group.key}`,
    );

    const headNote = computed(() =>
      state.fromItem
        ? t("crafting.mods.from_item", {
            base: localItemName(state.base),
            level: mods.level.value,
          })
        : t("crafting.mods.head_note", {
            prefixes: mods.columns.value[0].groups.length,
            suffixes: mods.columns.value[1].groups.length,
            level: mods.level.value,
          }),
    );

    const openWidget = useOpenWidget();

    function openBases() {
      showBases(pool.itemClass.value);
      openWidget?.("ext-bases");
    }

    return {
      t,
      data,
      error,
      state,
      query,
      ...pool,
      ...mods,
      current,
      open,
      pick,
      headNote,
      openWidget,
      openBases,
    };
  },
});
</script>

<style scoped>
.ext-mods {
  font-size: 0.875rem;
}
.ext-mods__error {
  color: var(--ext-verdict-skip);
}
</style>
