<template>
  <AppView
    class="ext-aug"
    art="augments"
    :title="t('crafting.augments.name')"
    :intro="t('crafting.augments.intro')"
  >
    <template #notice>
      <GameDataStale />
    </template>
    <template v-if="total" #toolbar>
      <GuideSearch v-model="query" guide="augments" :results="shown" />
      <SlotFilter v-model="slot" :groups="slotGroups" />
      <p class="ext-filters">
        <span class="ext-total">{{
          t("crafting.augments.total", [shown])
        }}</span>
      </p>
    </template>

    <AppAsyncState
      :status="status"
      :label="t('crafting.augments.loading')"
      :failure="t('crafting.augments.load_error', [error])"
      @retry="retry"
    />
    <AppEmptyState
      v-if="total && !shown"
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

    <AppCatalogLayout v-if="sections.length" v-model:open="open">
      <AugmentTable
        :sections="ordered"
        :groups="groups"
        :slot="slot"
        :slot-name="slotName"
        :sort="sort"
        :sorted-as="ariaSort"
        :row-attrs="rowAttrs"
        @sort="sortBy"
      />
      <template v-if="slot && current" #sheet>
        <AugmentSheet
          :augment="current"
          :piece-name="slotName(slot)"
          :group="groups[0]"
          :elsewhere="elsewhere"
        />
      </template>
    </AppCatalogLayout>

    <p v-if="total" class="ext-aug__muted ext-aug__foot">
      {{ t("crafting.augments.price_note") }}
      {{ t("crafting.augments.source") }}
    </p>
  </AppView>
</template>

<script lang="ts">
import { computed, defineComponent } from "vue";
import { AUGMENT_GROUP_IDS } from "../../core/crafting/augments";
import AppAsyncState from "../components/feedback/AppAsyncState.vue";
import { useExtI18n } from "../i18n";
import GameDataStale from "../game-data/GameDataStale.vue";
import AugmentSheet from "./AugmentSheet.vue";
import AugmentTable from "./AugmentTable.vue";
import { useCatalog } from "../composables/use-catalog";
import GuideSearch from "./GuideSearch.vue";
import SlotFilter from "./SlotFilter.vue";
import {
  AppButton,
  AppCatalogLayout,
  AppEmptyState,
  AppView,
} from "../components";
import { useAugments } from "./use-augments";

/**
 * Guia de runas, núcleos de alma e ídolos numa tabela só: cada linha é um
 * item, cada coluna um grupo de peças. Textos no idioma do jogo, pelos dados
 * do EE2; o que faltar lá fica em inglês, marcado.
 */
export default defineComponent({
  name: "ExtAugmentsPanel",
  components: {
    AppAsyncState,
    AppView,
    GameDataStale,
    AugmentSheet,
    AugmentTable,
    AppButton,
    AppCatalogLayout,
    AppEmptyState,
    GuideSearch,
    SlotFilter,
  },
  setup() {
    const { t } = useExtI18n();
    const augments = useAugments();

    const { current, open, rowAttrs } = useCatalog(
      computed(() => augments.ordered.value.flatMap((text) => text.rows)),
      (row) => row.id,
    );
    /** Os outros grupos de peças em que o item escolhido também entra. */
    const elsewhere = computed(() =>
      AUGMENT_GROUP_IDS.filter(
        (group) =>
          !augments.groups.value.includes(group) &&
          current.value?.all[group].length,
      ),
    );

    return { t, ...augments, current, open, rowAttrs, elsewhere };
  },
});
</script>

<style src="./augments.css" scoped></style>
<style scoped>
.ext-aug__foot {
  margin-top: var(--ext-space-3);
}
.ext-aug .ext-aug__slots {
  margin-top: var(--ext-space-2);
}
</style>
