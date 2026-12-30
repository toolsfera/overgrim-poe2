<template>
  <AppView
    class="ext-gems"
    art="gems"
    :title="t('reference.gems.name')"
    :intro="t('reference.gems.intro')"
  >
    <template #notice>
      <GameDataStale />
    </template>

    <template v-if="all.length && !error" #toolbar>
      <GuideSearch v-model="query" guide="gems" :results="rows.length" />
      <div class="ext-filters">
        <AppTabs
          :model-value="skillFilter ? 'support' : state.kind"
          :tabs="kindTabs"
          :label="t('reference.gems.kind')"
          @update:model-value="state.kind = $event"
        />
        <AppTabs
          v-model="state.attribute"
          :tabs="attributeTabs"
          :label="t('reference.gems.attribute')"
        />
        <AppSwitch v-if="inUse.size" v-model="state.mine"
          ><span>{{ t("reference.gems.mine") }}</span></AppSwitch
        >
        <span class="ext-total">{{
          t("reference.gems.total", [rows.length])
        }}</span>
      </div>

      <p v-if="skillFilter" class="ext-gems__for">
        <span>{{
          t("reference.gems.supports_for", [skillFilter.label, rows.length])
        }}</span>
        <button
          type="button"
          class="ext-link"
          @click="state.supportsFor = null"
        >
          {{ t("reference.gems.clear_supports_for") }}
        </button>
      </p>
    </template>

    <p v-if="error" class="ext-gems__error">
      {{ t("reference.load_error", [error]) }}
    </p>
    <template v-else-if="all.length">
      <AppEmptyState
        v-if="!rows.length"
        scene="gems"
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
        <GemTable
          :rows="shown"
          :sort="sort"
          :sorted-as="ariaSort"
          :row-attrs="rowAttrs"
          @sort="sortBy"
        />
        <AppButton
          v-if="rows.length > limit"
          class="ext-gems__more"
          :label="t('uniques.show_more', [rows.length - limit])"
          @click="limit += PAGE"
        />
        <template v-if="current" #sheet>
          <GemSheet
            :gem="current"
            :in-use="inUse"
            @supports="state.supportsFor = $event"
          />
        </template>
      </AppCatalogLayout>
    </template>
    <p v-else class="ext-gems__muted">{{ t("reference.loading") }}</p>
  </AppView>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import GameDataStale from "../game-data/GameDataStale.vue";
import { useExtI18n } from "../i18n";
import GuideSearch from "../crafting/GuideSearch.vue";
import { gemsState as state } from "./gems-store";
import { useCatalog } from "../composables/use-catalog";
import {
  AppTabs,
  AppButton,
  AppCatalogLayout,
  AppEmptyState,
  AppSwitch,
  AppView,
} from "../components";
import GemSheet from "./GemSheet.vue";
import GemTable from "./GemTable.vue";
import { PAGE, useGems } from "./use-gems";

/** Guia de gemas: habilidades e suportes, com tags, tier, atributo e descrição. */
export default defineComponent({
  name: "ExtGemsPanel",
  components: {
    AppView,
    GameDataStale,
    AppTabs,
    AppButton,
    AppCatalogLayout,
    AppEmptyState,
    AppSwitch,
    GuideSearch,
    GemSheet,
    GemTable,
  },
  setup() {
    const { t } = useExtI18n();
    const gems = useGems();
    const { current, open, rowAttrs } = useCatalog(
      gems.shown,
      (value) => value.gem.name,
    );

    return { t, PAGE, state, ...gems, current, open, rowAttrs };
  },
});
</script>

<style scoped>
.ext-gems {
  font-size: 0.875rem;
}
.ext-gems__muted {
  margin: 0;
  color: var(--ext-muted);
}
.ext-gems__error {
  color: var(--ext-verdict-skip);
}
.ext-gems__for {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  margin: 0;
  color: var(--ext-gold);
}
.ext-gems__more {
  justify-self: center;
}
</style>
