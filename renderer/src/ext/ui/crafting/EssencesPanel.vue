<template>
  <AppView
    class="ext-ess"
    art="essences"
    :title="t('crafting.essences.name')"
    :intro="t('crafting.essences.intro')"
  >
    <template #notice>
      <GameDataStale />
    </template>
    <template v-if="allRows.length" #toolbar>
      <GuideSearch v-model="query" guide="essences" :results="rows.length" />
      <SlotFilter v-model="slot" :groups="slotGroups" />
      <div class="ext-filters">
        <button
          v-if="prioritySlot"
          type="button"
          class="ext-chip ext-ess__prio"
          :aria-pressed="slot === prioritySlot.essenceSlot"
          @click="
            slot =
              slot === prioritySlot.essenceSlot ? '' : prioritySlot.essenceSlot
          "
        >
          {{
            t(
              slot === prioritySlot.essenceSlot
                ? "essences_priority.all_slots"
                : "essences_priority.filter_slot",
              [t(`build_checker.slot.${prioritySlot.gearSlot}`)],
            )
          }}
        </button>
        <span class="ext-total">{{
          t("crafting.essences.total", [families.length])
        }}</span>
      </div>
    </template>

    <AppEmptyState
      v-if="allRows.length && !rows.length"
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

    <AppAsyncState
      :status="status"
      :label="t('crafting.essences.loading')"
      :failure="t('crafting.essences.load_error', [error])"
      @retry="retry"
    />

    <AppCatalogLayout v-if="slot && families.length" v-model:open="open">
      <EssenceSlotTable
        :blocks="familyBlocks"
        :row-attrs="rowAttrs"
        :here="here"
      />
      <template v-if="current" #sheet>
        <EssenceSheet :family="current" :essence-slot="slot" :here="here" />
      </template>
    </AppCatalogLayout>

    <EssenceTable
      v-else-if="rows.length"
      :blocks="blocks"
      :groups="groups"
      :group-hint="groupHint"
    />

    <p v-if="allRows.length" class="ext-ess__muted ext-ess__foot">
      {{ t("crafting.essences.how") }} {{ t("crafting.essences.source") }}
    </p>
  </AppView>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import AppAsyncState from "../components/feedback/AppAsyncState.vue";
import { useExtI18n } from "../i18n";
import GameDataStale from "../game-data/GameDataStale.vue";
import { useCatalog } from "../composables/use-catalog";
import GuideSearch from "./GuideSearch.vue";
import SlotFilter from "./SlotFilter.vue";
import {
  AppButton,
  AppCatalogLayout,
  AppEmptyState,
  AppView,
} from "../components";
import EssenceSheet from "./essences-panel/EssenceSheet.vue";
import EssenceSlotTable from "./essences-panel/EssenceSlotTable.vue";
import EssenceTable from "./essences-panel/EssenceTable.vue";
import { useEssences } from "./essences-panel/use-essences";

/**
 * Guia de essências numa tabela só, sem seletor: cada linha é uma essência
 * (família e versão), cada coluna um grupo de peças, com "não funciona" onde
 * ela não entra. Os textos saem no idioma do jogo.
 */
export default defineComponent({
  name: "ExtEssencesPanel",
  components: {
    AppAsyncState,
    AppView,
    GameDataStale,
    AppButton,
    AppCatalogLayout,
    AppEmptyState,
    GuideSearch,
    SlotFilter,
    EssenceSheet,
    EssenceSlotTable,
    EssenceTable,
  },
  setup() {
    const { t } = useExtI18n();
    const essences = useEssences();
    const { current, open, rowAttrs } = useCatalog(
      essences.families,
      (file) => file.id,
    );

    return { t, ...essences, current, open, rowAttrs };
  },
});
</script>

<style src="./essences-panel/essences.css" scoped></style>
<style scoped>
.ext-ess__prio {
  justify-self: start;
  height: var(--ext-control);
  padding: 0 var(--ext-control-sm-pad);
  font-size: var(--ext-control-sm-text);
}
/* Sem elemento com estas duas classes hoje. */
.ext-ess__section .ext-ess__muted {
  display: block;
  font-family: var(--ext-font-body);
}
.ext-ess__foot {
  margin-top: var(--ext-space-3);
}
.ext-ess .ext-ess__slots {
  margin-top: var(--ext-space-2);
}
</style>
