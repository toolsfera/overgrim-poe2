<template>
  <AppWidgetLayout class="ext-theme ext-camp" ref="root">
    <template #header>
      <AppWindowBanner
        art="campaign"
        :title="t('reference.campaign.name')"
        :intro="t('reference.campaign.intro')"
      />
    </template>

    <template v-if="data && !error" #toolbar>
      <AppStageTabs
        v-if="allActs.length > 1"
        v-model="selectedAct"
        :stages="stages"
        :label="t('reference.campaign.name')"
      />
      <div class="ext-camp__filters">
        <GuideSearch v-model="query" guide="campaign" :results="resultCount" />
        <AppSwitch v-model="state.onlyRewards"
          ><span>{{ t("reference.campaign.only_rewards") }}</span></AppSwitch
        >
        <AppSwitch v-model="state.onlyMissing"
          ><span>{{ t("reference.campaign.only_missing") }}</span></AppSwitch
        >
      </div>
    </template>

    <p v-if="error" class="ext-camp__error">
      {{ t("reference.load_error", [error]) }}
    </p>
    <template v-else-if="data">
      <CampaignOverview
        :data="data"
        :acts="allActs"
        :act="selectedAct"
        @find="query = $event"
        @act="goToAct"
      />
      <AppEmptyState
        v-if="!acts.length"
        scene="search"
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
      <CampaignAct
        v-for="act in acts"
        :key="act.act"
        :data-act="act.act"
        :act="act"
        :here="hereId"
        :brief="brief"
      />
      <AppCallout :text="t('reference.campaign.sources')" />
    </template>
    <AppLoader v-else :label="t('reference.loading')" />

    <template v-if="data && !error" #footer>
      <ContextualAi topic="campaign" :context="aiContext" />
    </template>
  </AppWidgetLayout>
</template>

<script lang="ts">
import { computed, defineComponent, nextTick, ref, toRef, watch } from "vue";
import {
  campaignByAct,
  findArea,
  type CampaignArea,
  type CampaignData,
} from "../../core/reference/areas";
import { sightRows } from "../../core/reference/area-sights";
import {
  matchesSearch,
  searchHaystack,
  searchTerms,
} from "../../core/crafting/guide-search";
import { loadCampaign } from "../../adapters/ext-data/load-crafting-data";
import { gameName } from "../game-names";
import { useExtI18n } from "../i18n";
import { sightChip } from "../area/sight-chips";
import CampaignOverview from "./CampaignOverview.vue";
import CampaignAct from "./CampaignAct.vue";
import { rewardView, type AreaRow } from "./campaign-areas";
import { areaSights, loadSights } from "../area/sights-store";
import GuideSearch from "../crafting/GuideSearch.vue";
import ContextualAi from "../ai/ContextualAi.vue";
import { buildSummary } from "../../core/ai/build-summary";
import { selectedBuild } from "../build-checker/selected-build";
import { campaignState as state } from "./campaign-store";
import { campaignLive, sightState } from "./campaign-live";
import {
  AppWindowBanner,
  AppButton,
  AppEmptyState,
  AppLoader,
  AppCallout,
  AppStageTabs,
  AppSwitch,
  AppWidgetLayout,
} from "../components";

/** Guia da campanha: áreas por ato com nível, teleporte e recompensas permanentes. */
export default defineComponent({
  name: "ExtCampaignPanel",
  components: {
    AppWidgetLayout,
    CampaignAct,
    CampaignOverview,
    ContextualAi,
    AppWindowBanner,
    AppButton,
    AppEmptyState,
    AppLoader,
    AppCallout,
    AppStageTabs,
    AppSwitch,
    GuideSearch,
  },
  setup() {
    const { t, locale } = useExtI18n();
    const data = ref<CampaignData | null>(null);
    const error = ref<string | null>(null);
    const query = toRef(state, "query");

    Promise.all([loadCampaign(), loadSights()])
      .then(([r]) => r)
      .then((r) =>
        r.match(
          (value) => (data.value = value),
          (e) => (error.value = e),
        ),
      )
      .catch((e: unknown) => (error.value = String(e)));

    /** Área em que o log do jogo diz que o personagem está (id dos dados, não do log). */
    const hereId = computed(() =>
      data.value && campaignLive.areaId
        ? findArea(data.value, campaignLive.areaId)?.id
        : undefined,
    );
    const hereAct = computed(() =>
      data.value && hereId.value
        ? findArea(data.value, hereId.value)?.act
        : undefined,
    );
    /** Uma área (ou batalha da liga) com tudo o que há nela. */
    function areaView(area: CampaignArea): AreaRow {
      const known = areaSights.value.get(area.id);
      const name = known ? gameName(known.name) : area.name;
      const places = sightRows(
        area.id,
        known?.sights ?? [],
        data.value?.rewards ?? [],
        sightState,
      ).map((row) => ({
        row,
        chip: sightChip(row, t, locale.value),
        reward: row.reward && rewardView(row.reward),
      }));
      return {
        area,
        name,
        places,
        haystack: searchHaystack([
          area.name,
          name,
          t("reference.campaign.act", [area.act]),
          ...places.flatMap(({ row, chip, reward }) => [
            chip.title,
            row.sight?.name.en ?? "",
            row.reward?.quest ?? "",
            ...(row.reward?.stats ?? []),
            ...(row.reward?.options.flat() ?? []),
            ...(reward?.stats.map((s) => s.text) ?? []),
            ...(reward?.options.map((o) => o.text) ?? []),
          ]),
        ]),
      };
    }

    const terms = computed(() => searchTerms(query.value));
    /** Tudo de cada ato, sem os filtros da tela: é daqui que sai o resumo. */
    const allActs = computed(() => {
      if (!data.value) return [];
      return campaignByAct(data.value).map(({ act, levels, areas }) => {
        const battles = [...areaSights.value]
          .filter(([, sights]) => sights.act === act)
          .map(([id, { name, level }]) => ({
            id,
            name: name.en,
            act,
            level: level ?? 0,
            town: false,
            waypoint: false,
            alias: [],
          }))
          .sort((a, b) => a.level - b.level);
        const all = [...areas.map(({ area }) => area), ...battles].map(
          areaView,
        );
        const places = all.flatMap((row) => row.places);
        return {
          act,
          levels,
          total: places.length,
          done: places.filter((p) => p.row.state === "done").length,
          updateAreas: all
            .filter((row) => !row.area.town)
            .map(({ area }) => ({
              id: area.id,
              name: area.name,
              sights: areaSights.value.get(area.id)?.sights ?? [],
            })),
          areas: all,
        };
      });
    });
    const selectedAct = ref<number>(0);
    const initializedAct = ref(false);
    watch(
      () => [hereId.value, data.value] as const,
      ([here, loaded]) => {
        if (initializedAct.value || !loaded || !here) return;
        const area = findArea(loaded, here);
        if (area) {
          selectedAct.value = area.act;
          initializedAct.value = true;
        }
      },
      { immediate: true },
    );
    const stages = computed(() => [
      ...allActs.value.map(({ act, done, total }) => ({
        value: act,
        label: t("reference.campaign.act", [act]),
        note: t("reference.campaign.progress", [done, total]),
        progress: done / (total || 1),
        icon: act === hereAct.value ? ("pin" as const) : undefined,
        hint: act === hereAct.value ? t("reference.campaign.here") : undefined,
      })),
      { value: 0, label: t("reference.campaign.overview.all_acts") },
    ]);
    const acts = computed(() => {
      const searching = Boolean(terms.value.length);
      return allActs.value
        .filter(
          (act) =>
            searching ||
            selectedAct.value === 0 ||
            act.act === selectedAct.value,
        )
        .map((act) => ({
          ...act,
          areas: act.areas
            .filter((row) => matchesSearch(row.haystack, terms.value))
            .map((row) => ({
              ...row,
              places: row.places.filter(
                ({ row: { reward, state: done } }) =>
                  (!state.onlyRewards || reward) &&
                  (!state.onlyMissing || done !== "done"),
              ),
            }))
            .filter(
              (row) =>
                row.places.length || !(state.onlyRewards || state.onlyMissing),
            ),
        }))
        .filter((act) => act.areas.length);
    });
    /** Com tudo na tela e nada filtrado, cada ato abre só com os bônus permanentes. */
    const brief = computed(
      () =>
        selectedAct.value === 0 &&
        !terms.value.length &&
        !state.onlyRewards &&
        !state.onlyMissing,
    );
    function goToAct(act: number) {
      query.value = "";
      selectedAct.value = act;
      state.focusAct = act;
    }
    const root = ref<InstanceType<typeof AppWidgetLayout> | null>(null);
    watch(
      () => [state.focusAct, allActs.value.length] as const,
      async ([act, loaded]) => {
        if (!act || !loaded) return;
        selectedAct.value = act;
        state.focusAct = 0;
        await nextTick();
        (root.value?.$el as HTMLElement | undefined)
          ?.querySelector(`[data-act="${act}"]`)
          ?.scrollIntoView({ block: "start" });
      },
      { immediate: true },
    );
    const resultCount = computed(() =>
      acts.value.reduce((n, a) => n + a.areas.length, 0),
    );
    const aiContext = computed(() => {
      if (!data.value) return null;
      const current = findArea(data.value, campaignLive.areaId);
      const relevantActs =
        current && !query.value.trim()
          ? acts.value.filter((act) => act.act === current.act)
          : acts.value;
      if (!relevantActs.length) return null;
      return {
        currentArea: current?.name,
        characterLevel: campaignLive.charLevel || undefined,
        acts: relevantActs.map((act) => ({
          act: act.act,
          areas: act.areas.map(({ area, places }) => ({
            name: area.name,
            level: area.level,
            town: area.town,
            waypoint: area.waypoint,
            rewards: places.flatMap(({ row: { reward, state } }) =>
              reward
                ? {
                    quest: reward.quest,
                    taken: state === "done",
                    stats: reward.stats,
                    options: reward.options,
                  }
                : [],
            ),
            places: places.flatMap(({ row: { sight, kind, reward, state } }) =>
              sight && !reward ? { kind, name: sight.name.en, state } : [],
            ),
          })),
        })),
        build: selectedBuild.value
          ? buildSummary(selectedBuild.value.character)
          : null,
      };
    });

    return {
      t,
      data,
      error,
      state,
      query,
      acts,
      brief,
      selectedAct,
      root,
      aiContext,
      resultCount,
      allActs,
      goToAct,
      hereId,
      stages,
    };
  },
});
</script>

<style scoped>
.ext-camp {
  padding: var(--ext-window-pad);
  background: var(--ext-panel-surface);
  font-size: 0.875rem;
}
.ext-camp__error {
  color: var(--ext-verdict-skip);
}
.ext-camp__filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-3);
}
.ext-camp__filters > :first-child {
  flex: 1 1 16rem;
  max-width: 28rem;
}
</style>
