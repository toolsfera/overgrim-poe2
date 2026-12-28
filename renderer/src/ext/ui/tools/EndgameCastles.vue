<template>
  <ToolPanel :title="t('tools_new.castles.title')" banner="endgame-castles">
    <template #actions>
      <span class="ext-castles__source">
        <span>{{ league }}</span>
        <span
          v-if="snapshot"
          class="ext-tools-muted"
          :title="t('tools_new.castles.updated_at', [updated])"
          >{{ ago(snapshot.updated) }}</span
        >
        <ExtButton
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
      <ExtNote tone="bad" :text="t('tools_new.castles.failed', [error])" />
      <ExtField :label="t('tools_new.castles.league')">
        <ExtInput v-model.trim="league" maxlength="100" />
      </ExtField>
      <ExtButton
        type="submit"
        :disabled="busy || !league"
        :label="t('tools_new.castles.retry')"
      />
    </form>
    <ExtNote v-else-if="!snapshot" :text="t('tools_new.loading')" />

    <template v-if="snapshot">
      <div class="ext-castles__filters">
        <div
          class="ext-castles__factions"
          role="group"
          :aria-label="t('tools_new.castles.faction')"
        >
          <button
            v-for="entry in factions"
            :key="entry.faction"
            type="button"
            class="ext-chip ext-castles__faction"
            :aria-pressed="faction === entry.faction"
            :title="t('tools_new.castles.only', [entry.faction])"
            @click="faction = faction === entry.faction ? '' : entry.faction"
          >
            <FactionMark :faction="entry.faction" />
            <span>{{ entry.faction }}</span>
            <strong>{{ entry.count }}</strong>
          </button>
          <template v-for="flag in FLAGS" :key="flag">
            <button
              v-if="flagCount[flag]"
              type="button"
              class="ext-chip ext-castles__faction ext-castles__faction--state"
              :aria-pressed="status === flag"
              @click="status = status === flag ? '' : flag"
            >
              <ExtIcon :name="FLAG_ICONS[flag]" />
              <span>{{ flagName(flag) }}</span>
              <strong>{{ flagCount[flag] }}</strong>
            </button>
          </template>
        </div>
        <ExtInput
          v-model.trim="query"
          class="ext-castles__search"
          type="search"
          :placeholder="t('tools_new.castles.find_owner')"
          :aria-label="t('tools_new.castles.find_owner')"
        />
      </div>

      <CastleMapView
        :castles="all"
        :visible="visible"
        :selected="selectedId"
        :label="t('tools_new.castles.map')"
        :describe="describe"
        @select="selectFromMap"
      />
      <div class="ext-castles__legend" aria-hidden="true">
        <span><FactionMark faction="Maraketh" /> Maraketh</span>
        <span><FactionMark faction="Ezomyte" /> Ezomyte</span>
        <span><FactionMark faction="Karui" /> Karui</span>
        <span class="ext-castles__legend-ring ext-castles__legend-ring--attack">
          {{ t("castles_legend.attack") }}
        </span>
        <span class="ext-castles__legend-ring ext-castles__legend-ring--moon">
          {{ t("castles_legend.moon") }}
        </span>
      </div>

      <article v-if="selected" class="ext-castles__detail">
        <header>
          <FactionMark :faction="selected.faction" />
          <h3>{{ t("tools_new.castles.castle", [selected.index]) }}</h3>
          <span>{{ selected.faction }}</span>
          <ExtBadge
            v-for="flag in flagsOf(selected)"
            :key="flag"
            tone="bad"
            :icon="FLAG_ICONS[flag]"
            :label="flagName(flag)"
          />
          <ExtButton
            class="ext-castles__close"
            variant="ghost"
            icon="close"
            icon-only
            small
            :label="t('tools_new.castles.close')"
            @click="selectedId = null"
          />
        </header>
        <dl>
          <div>
            <dt>{{ t("tools_new.castles.owner") }}</dt>
            <dd>{{ selected.account || t("tools_new.castles.unclaimed") }}</dd>
          </div>
          <div>
            <dt>{{ t("tools_new.castles.strength") }}</dt>
            <dd>{{ strength(selected) }}</dd>
          </div>
          <div>
            <dt>{{ t("tools_new.castles.commanders") }}</dt>
            <dd>{{ formatNumber(selected.commanders, locale) }}</dd>
          </div>
          <div v-if="selected.captured">
            <dt>{{ t("tools_new.castles.captured") }}</dt>
            <dd>{{ ago(selected.captured) }}</dd>
          </div>
        </dl>
        <div v-if="neighbors.length" class="ext-castles__neighbors">
          <span class="ext-tools-muted">{{
            t("tools_new.castles.neighbors")
          }}</span>
          <button
            v-for="near in neighbors"
            :key="near.index"
            type="button"
            class="ext-chip ext-castles__near"
            :title="describe(near)"
            @click="selectedId = near.index"
          >
            <FactionMark :faction="near.faction" />#{{ near.index }}
          </button>
        </div>
      </article>

      <table v-if="shown.length" class="ext-table">
        <thead>
          <tr>
            <th
              v-for="col in COLUMNS"
              :key="col"
              :class="{ 'ext-table__num': col === 'commanders' }"
              :aria-sort="ariaSort(col)"
            >
              <ExtSortHeader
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
            :data-castle-row="castle.index"
            class="ext-table__pick"
            :data-on="castle.index === selectedId"
            @click="toggle(castle.index)"
          >
            <td>
              <button
                type="button"
                class="ext-castles__pick"
                :aria-pressed="castle.index === selectedId"
              >
                <FactionMark :faction="castle.faction" />
                {{ castle.faction }}
                <span class="ext-tools-muted">#{{ castle.index }}</span>
                <ExtIcon
                  :name="FLAG_ICONS[flag]"
                  v-for="flag in flagsOf(castle)"
                  :key="flag"
                  class="ext-castles__flag"
                  :title="flagName(flag)"
                />
              </button>
            </td>
            <td>{{ castle.account || t("tools_new.castles.unclaimed") }}</td>
            <td>
              <span class="ext-castles__strength">
                <span
                  ><span
                    :style="{ width: `${castle.relative_strength * 100}%` }"
                /></span>
                {{ strength(castle) }}
              </span>
            </td>
            <td class="ext-table__num">
              {{ formatNumber(castle.commanders, locale) }}
            </td>
          </tr>
        </tbody>
      </table>
      <ExtEmptyState
        v-else
        scene="uniques"
        compact
        :headline="t('empty_state.search_headline')"
        :title="t('tools_new.castles.none')"
      >
        <ExtButton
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
      </ExtEmptyState>
      <ExtButton
        v-if="shown.length > limit"
        variant="ghost"
        :label="t('tools_new.castles.more', [shown.length - limit])"
        @click="limit = shown.length"
      />
    </template>
  </ToolPanel>
</template>

<script setup lang="ts">
import type { IconName } from "../icons/icons";
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import { AppConfig } from "@/web/Config";
import { loadCastles } from "../../adapters/host/public-market";
import { factionCounts } from "../../core/tools/castle-map";
import type { Castle, CastleSnapshot } from "../../core/tools/public-market";
import { formatNumber, intlLocale, useExtI18n } from "../i18n";
import CastleMapView from "./CastleMapView.vue";
import FactionMark from "./FactionMark.vue";
import ToolPanel from "./ToolPanel.vue";
import {
  ExtBadge,
  ExtButton,
  ExtEmptyState,
  ExtField,
  ExtIcon,
  ExtInput,
  ExtNote,
  ExtSortHeader,
} from "../components";
import { useSort } from "../composables/sort";

type Flag = "UnderAttack" | "BloodMoon";
const FLAGS: readonly Flag[] = ["UnderAttack", "BloodMoon"];
const FLAG_ICONS: Record<Flag, IconName> = {
  UnderAttack: "fire",
  BloodMoon: "moon",
};
const PAGE = 20;

const { t, locale } = useExtI18n();
const league = ref(AppConfig().leagueId ?? "");
const faction = ref("");
const status = ref<"" | Flag>("");
const query = ref("");
const busy = ref(false);
const error = ref("");
const limit = ref(PAGE);
const selectedId = ref<number | null>(null);
const snapshot = ref<CastleSnapshot | null>(null);
let controller: AbortController | undefined;

const all = computed(() => snapshot.value?.data ?? []);
const byIndex = computed(() => new Map(all.value.map((c) => [c.index, c])));
const selected = computed(() =>
  selectedId.value === null ? undefined : byIndex.value.get(selectedId.value),
);
const neighbors = computed(() =>
  (selected.value?.adjacent_castle_indices ?? []).flatMap(
    (id) => byIndex.value.get(id) ?? [],
  ),
);
const factions = computed(() => factionCounts(all.value));
const flagCount = computed(() => ({
  UnderAttack: all.value.filter((c) => c.flags?.UnderAttack).length,
  BloodMoon: all.value.filter((c) => c.flags?.BloodMoon).length,
}));
const shown = computed(() => {
  const wanted = query.value.toLowerCase();
  return all.value.filter(
    (c) =>
      (!faction.value || c.faction === faction.value) &&
      (!status.value || c.flags?.[status.value]) &&
      (!wanted || c.account?.toLowerCase().includes(wanted)),
  );
});
const visible = computed(() => new Set(shown.value.map((c) => c.index)));

const COLUMNS = ["faction", "owner", "strength", "commanders"] as const;
const { sort, sorted, sortBy, ariaSort } = useSort(
  shown,
  {
    faction: { value: (c) => c.faction },
    owner: { value: (c) => c.account?.toLowerCase() },
    // O mais fraco primeiro: é o que dá para tomar.
    strength: { value: (c) => c.relative_strength, first: "asc" },
    commanders: { value: (c) => c.commanders, first: "desc" },
  },
  { key: "commanders", direction: "desc" },
);

const updated = computed(() => {
  const date = new Date(snapshot.value?.updated ?? "");
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat(intlLocale(locale.value), {
        dateStyle: "short",
        timeStyle: "short",
      }).format(date)
    : t("tools_new.castles.unknown_time");
});

/** "há 3 horas", na maior unidade que cabe. */
function ago(iso: string | null | undefined): string {
  const minutes = (Date.parse(iso ?? "") - Date.now()) / 60_000;
  if (!Number.isFinite(minutes)) return t("tools_new.castles.unknown_time");
  const format = new Intl.RelativeTimeFormat(intlLocale(locale.value), {
    numeric: "auto",
  });
  if (minutes > -60) return format.format(Math.round(minutes), "minute");
  if (minutes > -60 * 24)
    return format.format(Math.round(minutes / 60), "hour");
  return format.format(Math.round(minutes / 60 / 24), "day");
}

watch([faction, status, query], () => (limit.value = PAGE));
function toggle(index: number) {
  selectedId.value = selectedId.value === index ? null : index;
}
function selectFromMap(index: number) {
  toggle(index);
  if (selectedId.value == null) return;
  const pos = sorted.value.findIndex((c) => c.index === index);
  if (pos >= limit.value) limit.value = pos + 1;
  nextTick(() => {
    document
      .querySelector(`[data-castle-row="${index}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }).catch(() => undefined);
}
function strength(castle: Castle) {
  return `${formatNumber(Math.round(castle.relative_strength * 100), locale.value)}%`;
}
function flagsOf(castle: Castle): Flag[] {
  return FLAGS.filter((flag) => castle.flags?.[flag]);
}
function flagName(flag: Flag) {
  return t(`tools_new.castles.${flag === "UnderAttack" ? "attack" : "moon"}`);
}
function describe(castle: Castle): string {
  return [
    `#${castle.index} ${castle.faction}`,
    castle.account || t("tools_new.castles.unclaimed"),
    ...flagsOf(castle).map(flagName),
  ].join("\n");
}

async function refresh() {
  if (!league.value || busy.value) return;
  const request = new AbortController();
  controller = request;
  busy.value = true;
  error.value = "";
  try {
    snapshot.value = await loadCastles(league.value, request.signal);
    if (!factions.value.some((f) => f.faction === faction.value))
      faction.value = "";
    if (status.value && !flagCount.value[status.value]) status.value = "";
    if (!selected.value) selectedId.value = null;
  } catch (e) {
    if (!request.signal.aborted) error.value = String(e);
  } finally {
    busy.value = false;
  }
}

onMounted(refresh);
onBeforeUnmount(() => controller?.abort());
</script>

<style src="./tools.css" scoped></style>
<style scoped>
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
.ext-castles__source,
.ext-castles__filters,
.ext-castles__factions,
.ext-castles__neighbors {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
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
.ext-castles__filters {
  justify-content: space-between;
}
.ext-castles__faction:hover {
  border-color: var(--ext-field-line);
}
.ext-castles__faction[aria-pressed="true"] {
  border-color: var(--ext-gold);
  background: var(--ext-selected);
}
.ext-castles__faction strong {
  color: var(--ext-gold);
  font-variant-numeric: tabular-nums;
}
.ext-castles__faction--state i,
.ext-castles__flag {
  color: var(--ext-verdict-skip);
}
.ext-castles__search {
  width: 14rem;
}
.ext-castles__detail {
  display: grid;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-castles__detail header {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-castles__detail h3 {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-castles__close {
  margin-left: auto;
}
.ext-castles__detail dl {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2) 2rem;
  margin: 0;
}
.ext-castles__detail dt {
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-castles__detail dd {
  margin: 0;
}
.ext-castles__near {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  padding: 0.125rem var(--ext-space-2);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
}
.ext-castles__near:hover {
  border-color: var(--ext-gold);
  color: var(--ext-gold);
}
.ext-castles__pick {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  color: inherit;
}
.ext-castles__strength {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  font-variant-numeric: tabular-nums;
}
.ext-castles__strength > span {
  width: 5rem;
  height: 0.375rem;
  border-radius: 999px;
  background: var(--ext-line);
  overflow: hidden;
}
.ext-castles__strength > span > span {
  display: block;
  height: 100%;
  background: var(--ext-bronze);
}
</style>
