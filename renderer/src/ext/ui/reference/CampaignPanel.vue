<template>
  <ExtWidgetLayout class="ext-theme ext-camp" ref="root">
    <template #header>
      <ExtBanner
        art="campaign"
        :title="t('reference.campaign.name')"
        :intro="t('reference.campaign.intro')"
      />
    </template>

    <template v-if="data && !error" #toolbar>
      <ExtTabs
        v-if="actTabs.length > 2"
        v-model="selectedAct"
        nav
        :tabs="actTabs"
        :label="t('reference.campaign.name')"
      />
      <div class="ext-camp__filters">
        <GuideSearch v-model="query" guide="campaign" :results="resultCount" />
        <ExtSwitch v-model="state.onlyRewards"
          ><span>{{ t("reference.campaign.only_rewards") }}</span></ExtSwitch
        >
        <ExtSwitch v-model="state.onlyMissing"
          ><span>{{ t("reference.campaign.only_missing") }}</span></ExtSwitch
        >
      </div>
    </template>

    <p v-if="error" class="ext-camp__error">
      {{ t("reference.load_error", [error]) }}
    </p>
    <template v-else-if="data">
      <CampaignOverview :data="data" :acts="allActs" @find="query = $event" />
      <ExtEmptyState
        v-if="!acts.length"
        scene="search"
        :headline="t('empty_state.search_headline')"
        :title="t('guides.no_results', [query.trim()])"
        :description="t('empty_state.search_description')"
      >
        <ExtButton
          small
          variant="ghost"
          icon="close"
          :label="t('empty_state.clear_search')"
          @click="query = ''"
        />
      </ExtEmptyState>
      <section
        v-for="act in acts"
        :key="act.act"
        class="ext-camp__act"
        :data-act="act.act"
      >
        <header class="ext-camp__act-head">
          <h3 class="ext-camp__act-title">
            {{ t("reference.campaign.act", [act.act]) }}
            <span class="ext-camp__muted-inline">{{
              t("reference.campaign.levels", act.levels)
            }}</span>
            <span class="ext-camp__muted-inline">{{
              t("reference.campaign.progress", [act.done, act.total])
            }}</span>
          </h3>
          <SightUpdatePanel :act="act.act" :areas="act.updateAreas" />
        </header>
        <table class="ext-table ext-table--top ext-camp__table">
          <colgroup>
            <col class="ext-camp__col-area" />
            <col class="ext-camp__col-level" />
            <col class="ext-camp__col-wp" />
            <col />
          </colgroup>
          <thead>
            <tr>
              <th>{{ t("reference.campaign.area") }}</th>
              <th class="ext-table__num">
                {{ t("reference.campaign.level") }}
              </th>
              <th>{{ t("reference.campaign.waypoint") }}</th>
              <th>{{ t("reference.campaign.reward") }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in act.areas"
              :key="row.area.id"
              :data-on="row.area.id === hereId"
              :class="{
                'ext-camp__town': row.area.town,
              }"
            >
              <th scope="row">
                {{ row.name }}
                <span v-if="row.area.town" class="ext-camp__tag">{{
                  t("reference.campaign.town")
                }}</span>
                <span
                  v-if="row.area.id === hereId"
                  class="ext-camp__here-tag"
                  >{{ t("reference.campaign.here") }}</span
                >
              </th>
              <td class="ext-table__num">{{ row.area.level }}</td>
              <td>
                <span
                  v-if="row.area.waypoint"
                  class="ext-camp__yes"
                  :aria-label="t('reference.campaign.has_waypoint')"
                  >✓</span
                >
              </td>
              <td>
                <div class="ext-camp__sights">
                  <div
                    v-for="place in row.places"
                    :key="place.chip.key"
                    class="ext-camp__place"
                    :class="{ 'ext-camp__place--wide': place.reward }"
                  >
                    <SightChipButton
                      :chip="place.chip"
                      :label="place.chip.name"
                      editable
                    />
                    <template v-if="place.reward">
                      <span
                        v-for="(line, i) in place.reward.stats"
                        :key="`s${i}`"
                        class="ext-camp__stat"
                        >{{ line.text
                        }}<span v-if="!line.translated" class="ext-camp__en">{{
                          t("crafting.mods.untranslated")
                        }}</span></span
                      >
                      <template v-if="place.reward.options.length">
                        <span class="ext-camp__muted-inline">{{
                          t("reference.campaign.choose")
                        }}</span>
                        <span
                          v-for="(option, i) in place.reward.options"
                          :key="`o${i}`"
                          class="ext-camp__option"
                          >{{ option.text
                          }}<span
                            v-if="!option.translated"
                            class="ext-camp__en"
                            >{{ t("crafting.mods.untranslated") }}</span
                          ></span
                        >
                      </template>
                    </template>
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
      <p class="ext-camp__muted ext-camp__foot">
        {{ t("reference.campaign.sources") }}
      </p>
    </template>
    <ExtLoader v-else :label="t('reference.loading')" />

    <template v-if="data && !error" #footer>
      <ContextualAi topic="campaign" :context="aiContext" />
    </template>
  </ExtWidgetLayout>
</template>

<script lang="ts">
import { computed, defineComponent, nextTick, ref, toRef, watch } from "vue";
import {
  campaignByAct,
  findArea,
  type CampaignArea,
  type CampaignData,
  type QuestReward,
} from "../../core/reference/areas";
import { sightRows } from "../../core/reference/area-sights";
import {
  matchesSearch,
  searchHaystack,
  searchTerms,
} from "../../core/crafting/guide-search";
import { loadCampaign } from "../../adapters/ext-data/load-crafting-data";
import { tierModText } from "../../adapters/ee2-data/crafting-text";
import { gameName } from "../game-names";
import { useExtI18n } from "../i18n";
import { sightChip } from "../area/sight-chips";
import CampaignOverview from "./CampaignOverview.vue";
import SightChipButton from "../area/SightChipButton.vue";
import SightUpdatePanel from "../area/SightUpdatePanel.vue";
import { areaSights, loadSights } from "../area/sights-store";
import GuideSearch from "../crafting/GuideSearch.vue";
import ContextualAi from "../ai/ContextualAi.vue";
import { buildSummary } from "../../core/ai/build-summary";
import { selectedBuild } from "../build-checker/selected-build";
import { campaignState as state } from "./campaign-store";
import { campaignLive, sightState } from "./campaign-live";
import {
  ExtBanner,
  ExtButton,
  ExtEmptyState,
  ExtLoader,
  ExtSwitch,
  ExtTabs,
  ExtWidgetLayout,
} from "../components";

/** Várias linhas de uma recompensa numa frase só, no idioma do jogo. */
function joinLines(lines: string[]) {
  const views = lines.map(tierModText);
  return {
    text: views.map((v) => v.text).join(", "),
    translated: views.every((v) => v.translated),
  };
}

function rewardView(r: QuestReward) {
  return {
    stats: r.stats.map(tierModText),
    options: r.options.map(joinLines),
  };
}

/** Guia da campanha: áreas por ato com nível, teleporte e recompensas permanentes. */
export default defineComponent({
  name: "ExtCampaignPanel",
  components: {
    ExtWidgetLayout,
    CampaignOverview,
    ContextualAi,
    ExtBanner,
    ExtButton,
    ExtEmptyState,
    ExtLoader,
    ExtSwitch,
    ExtTabs,
    GuideSearch,
    SightChipButton,
    SightUpdatePanel,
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
    /** Uma área (ou batalha da liga) com tudo o que há nela. */
    function areaView(area: CampaignArea) {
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
    const actTabs = computed(() => [
      ...allActs.value.map((act) => ({
        value: act.act,
        label: t("reference.campaign.act", [act.act]),
        count: act.total - act.done || undefined,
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
    function goToAct(act: number) {
      query.value = "";
      selectedAct.value = act;
      state.focusAct = act;
    }
    const root = ref<InstanceType<typeof ExtWidgetLayout> | null>(null);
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
      selectedAct,
      actTabs,
      root,
      aiContext,
      resultCount,
      allActs,
      goToAct,
      hereId,
    };
  },
});
</script>

<style scoped>
.ext-camp {
  padding: var(--ext-space-3);
  background: var(--ext-panel-surface);
  font-size: 0.875rem;
}
.ext-camp__muted {
  margin: var(--ext-space-1) 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-camp__muted-inline {
  margin-left: var(--ext-space-2);
  color: var(--ext-muted);
  font-family: var(--ext-font-body);
  font-size: 0.8125rem;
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
.ext-camp__act {
  margin-top: var(--ext-space-3);
}
/* O título e o botão dividem a linha; a resposta da IA, quando vem, desce inteira. */
.ext-camp__act-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 var(--ext-space-3);
}
.ext-camp__act-title {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-camp__table {
  table-layout: fixed;
}
.ext-camp__col-area {
  width: 18rem;
}
.ext-camp__col-level {
  width: 4.5rem;
}
.ext-camp__col-wp {
  width: 7rem;
}
.ext-camp__town th {
  color: var(--ext-gold);
}
.ext-camp__tag {
  margin-left: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-camp__yes {
  color: var(--ext-verdict-run);
}
.ext-camp__here-tag {
  margin-left: var(--ext-space-2);
  color: var(--ext-gold);
  font-size: 0.75rem;
}
.ext-camp__sights {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-1) var(--ext-space-3);
}
.ext-camp__place {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}
.ext-camp__place--wide {
  flex-basis: 100%;
}
.ext-camp__stat {
  margin-left: var(--ext-space-2);
  color: color-mix(in srgb, var(--ext-gold) 72%, var(--ext-ink));
}
.ext-camp__stat + .ext-camp__stat::before {
  content: ", ";
  color: var(--ext-muted);
}
.ext-camp__option {
  flex-basis: 100%;
  padding-left: var(--ext-space-3);
  color: color-mix(in srgb, var(--ext-gold) 72%, var(--ext-ink));
}
.ext-camp__en {
  margin-left: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-camp__foot {
  margin-top: var(--ext-space-3);
}
</style>
