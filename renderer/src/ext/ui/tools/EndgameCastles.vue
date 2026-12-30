<template>
  <AppView :title="t('tools_new.castles.title')" art="endgame-castles" sized>
    <template #actions>
      <span class="ext-castles__source">
        <span>{{ league }}</span>
        <span
          v-if="snapshot"
          class="ext-tools-muted"
          :title="t('tools_new.castles.updated_at', [updated])"
          >{{ ago(snapshot.updated) }}</span
        >
        <AppButton
          variant="ghost"
          icon="refresh"
          icon-only
          :loading="busy"
          :disabled="!league"
          :label="t('tools_new.refresh')"
          @click="refresh"
        />
      </span>
    </template>

    <!-- A liga já vem das configurações; o campo só aparece quando ela não responde. -->
    <form v-if="error" class="ext-castles__retry" @submit.prevent="refresh">
      <AppCallout tone="bad" :text="t('tools_new.castles.failed', [error])" />
      <AppField :label="t('tools_new.castles.league')">
        <AppInput v-model.trim="league" maxlength="100" />
      </AppField>
      <AppButton
        type="submit"
        :disabled="busy || !league"
        :label="t('tools_new.castles.retry')"
      />
    </form>
    <AppCallout v-else-if="!snapshot" :text="t('tools_new.loading')" />

    <template v-if="snapshot" #toolbar>
      <CastleFilters
        v-model:faction="faction"
        v-model:status="status"
        v-model:query="query"
        :factions="factions"
        :flag-count="flagCount"
        :flag-name="flagName"
      />
    </template>
    <div v-if="snapshot" class="ext-castles">
      <div class="ext-castles__cols">
        <div class="ext-castles__map">
          <CastleMapView
            :castles="all"
            :visible="visible"
            :selected="selected?.index ?? null"
            :label="t('tools_new.castles.map')"
            :describe="describe"
            @select="selectedId = $event"
          />
          <div class="ext-castles__legend" aria-hidden="true">
            <span><FactionMark faction="Maraketh" /> Maraketh</span>
            <span><FactionMark faction="Ezomyte" /> Ezomyte</span>
            <span><FactionMark faction="Karui" /> Karui</span>
            <span
              class="ext-castles__legend-ring ext-castles__legend-ring--attack"
            >
              {{ t("castles_legend.attack") }}
            </span>
            <span
              class="ext-castles__legend-ring ext-castles__legend-ring--moon"
            >
              {{ t("castles_legend.moon") }}
            </span>
          </div>
        </div>
        <div class="ext-castles__side">
          <CastleDetail
            v-if="selected"
            :castle="selected"
            :facts="facts"
            :neighbors="neighbors"
            :flag-name="flagName"
            :describe="describe"
            @select="selectedId = $event"
          />
          <section class="ext-part">
            <h4>{{ t("tools_new.castles.list") }}</h4>
            <table v-if="shown.length" class="ext-table">
              <thead>
                <tr>
                  <th
                    v-for="col in COLUMNS"
                    :key="col"
                    :class="{
                      'ext-table__num':
                        col === 'commanders' || col === 'strength',
                    }"
                    :aria-sort="ariaSort(col)"
                  >
                    <AppSortHeader
                      :sort="sort"
                      :k="col"
                      :label="t(`tools_new.castles.${col}`)"
                      @sort="sortBy"
                    />
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="castle in sorted.slice(0, limit)"
                  :key="castle.index"
                  class="ext-table__pick"
                  :data-on="castle.index === selected?.index"
                  @click="selectedId = castle.index"
                >
                  <td>
                    <button
                      type="button"
                      class="ext-castles__pick"
                      :aria-pressed="castle.index === selected?.index"
                    >
                      <FactionMark :faction="castle.faction" />
                      {{ castle.faction }}
                      <span class="ext-tools-muted">#{{ castle.index }}</span>
                      <AppIcon
                        :name="FLAG_ICONS[flag]"
                        v-for="flag in flagsOf(castle)"
                        :key="flag"
                        class="ext-castles__flag"
                        :title="flagName(flag)"
                      />
                    </button>
                  </td>
                  <td>
                    {{ castle.account || t("tools_new.castles.unclaimed") }}
                  </td>
                  <td class="ext-table__num">
                    {{ strength(castle) }}
                  </td>
                  <td class="ext-table__num">
                    {{ formatNumber(castle.commanders, locale) }}
                  </td>
                </tr>
              </tbody>
            </table>
            <AppEmptyState
              v-else
              scene="uniques"
              compact
              :headline="t('empty_state.search_headline')"
              :title="t('tools_new.castles.none')"
            >
              <AppButton
                small
                variant="ghost"
                icon="close"
                :label="t('empty_state.clear_filters')"
                @click="
                  faction = '';
                  status = '';
                  query = '';
                "
              />
            </AppEmptyState>
            <AppButton
              v-if="shown.length > limit"
              variant="ghost"
              :label="t('tools_new.castles.more', [shown.length - limit])"
              @click="limit = shown.length"
            />
          </section>
        </div>
      </div>
    </div>
  </AppView>
</template>

<script setup lang="ts">
import { formatNumber, useExtI18n } from "../i18n";
import CastleDetail from "./CastleDetail.vue";
import CastleFilters from "./CastleFilters.vue";
import CastleMapView from "./CastleMapView.vue";
import FactionMark from "./FactionMark.vue";
import { FLAG_ICONS, flagsOf, useCastles } from "./use-castles";
import AppView from "../layouts/AppView.vue";
import {
  AppButton,
  AppEmptyState,
  AppField,
  AppIcon,
  AppInput,
  AppCallout,
  AppSortHeader,
} from "../components";

const COLUMNS = ["faction", "owner", "strength", "commanders"] as const;

const { t, locale } = useExtI18n();
const {
  league,
  faction,
  status,
  query,
  busy,
  error,
  limit,
  selectedId,
  snapshot,
  all,
  selected,
  facts,
  neighbors,
  factions,
  flagCount,
  shown,
  visible,
  sort,
  sorted,
  sortBy,
  ariaSort,
  updated,
  ago,
  strength,
  flagName,
  describe,
  refresh,
} = useCastles();
</script>

<style src="./tools.css" scoped></style>
<style src="./castles-shared.css" scoped></style>
<style scoped>
.ext-castles {
  container-type: inline-size;
  overflow: hidden;
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-castles__cols {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}
.ext-castles__map {
  display: grid;
  align-content: start;
  gap: var(--ext-space-3);
  padding: var(--ext-space-4);
}
.ext-castles__side {
  min-width: 0;
  background: color-mix(in srgb, var(--ext-ink) 4%, transparent);
}
/* O mapa grande de um lado; do outro, o castelo escolhido e a lista. */
@container (min-width: 60rem) {
  .ext-castles__cols {
    grid-template-columns: minmax(0, 1fr) clamp(29.5rem, 34cqi, 33rem);
  }
}
.ext-castles__legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-4);
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}
.ext-castles__legend > span {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
}
.ext-castles__legend-ring::before {
  content: "";
  display: inline-block;
  width: 0.75rem;
  height: 0.75rem;
  border: 2px solid var(--ext-verdict-skip);
  border-radius: 50%;
}
.ext-castles__legend-ring--moon::before {
  border-color: var(--ext-glow);
}
/* Junto do título: à direita fica a pintura do cabeçalho. */
.ext-castles__source {
  margin-right: auto;
  font-size: 0.8125rem;
}
.ext-castles__retry {
  display: grid;
  justify-items: start;
  gap: var(--ext-space-2);
}
.ext-castles__flag {
  color: var(--ext-verdict-skip);
}
.ext-castles td {
  overflow-wrap: anywhere;
}
.ext-castles__pick {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  color: inherit;
}
</style>
