<template>
  <ExtWidgetLayout class="ext-theme ext-bases">
    <template #header>
      <ExtBanner
        art="bases"
        :title="t('reference.bases.name')"
        :intro="t('reference.bases.intro')"
      />
      <GameDataStale />
    </template>

    <template v-if="all.length && !error" #toolbar>
      <GuideSearch v-model="query" guide="bases" :results="rows.length" />
      <ItemClassPicker
        :model-value="state.itemClass"
        :base="piece?.base"
        @update:model-value="pickClass"
        @piece="piece = $event"
      />
      <div class="ext-filters">
        <ExtTabs
          v-if="profiles.length > 1"
          :model-value="profile"
          :tabs="profileTabs"
          :label="t('reference.bases.profile')"
          @update:model-value="state.profile = $event"
        />
        <ExtSwitch
          v-if="build"
          v-model="state.forBuild"
          class="ext-bases__check"
          :title="wearHint"
          >{{ t("reference.bases.for_build", [build.level]) }}</ExtSwitch
        >
        <ExtButton
          small
          variant="ghost"
          icon="tune"
          :aria-expanded="state.more"
          :label="t('reference.bases.more')"
          @click="toggleMore"
        />
        <span class="ext-total">{{
          t("reference.bases.total", [rows.length])
        }}</span>
      </div>
      <div v-if="state.more" class="ext-filters">
        <ExtSwitch class="ext-bases__check" v-model="state.runic">{{
          t("reference.bases.runic", [runicCount])
        }}</ExtSwitch>
        <ExtSwitch
          class="ext-bases__check"
          v-model="state.communityOnly"
          :disabled="!community"
          >{{ t("reference.bases.crafting.community_only") }}</ExtSwitch
        >
        <ExtButton
          small
          :aria-expanded="state.editingFilter"
          @click="state.editingFilter = !state.editingFilter"
          icon="filter"
          :label="t('reference.bases.crafting.filter')"
        />
      </div>
    </template>

    <p v-if="error" class="ext-bases__error">
      {{ t("reference.load_error", [error]) }}
    </p>
    <template v-else-if="all.length">
      <p
        v-if="community && (state.communityOnly || state.editingFilter)"
        class="ext-bases__muted"
      >
        {{
          t("reference.bases.crafting.community_note", {
            level: community.itemLevel,
          })
        }}
        <a
          class="ext-link"
          :href="community.source.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ community.source.name }} {{ community.source.version }}
        </a>
      </p>
      <p v-else-if="communityError" class="ext-bases__muted">
        {{ t("reference.bases.crafting.community_error") }}
      </p>
      <CraftingBaseFilter
        v-if="state.editingFilter"
        :selected="selectedBases"
        :item-level="filterLevel"
        :can-add-suggested="suggestedBases.length > 0"
        :context="filterContext"
        :subject="classLabel"
        @update:item-level="setFilterLevel"
        @add-suggested="addSuggested"
        @clear="setFilterBases([])"
        @remove="toggleFilterBase"
      />

      <ExtEmptyState
        v-if="!rows.length"
        scene="craft"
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
      <ExtCatalog v-else v-model:open="open">
        <table class="ext-table ext-bases__table">
          <thead>
            <tr>
              <th
                v-for="col in headers"
                :key="col.key"
                :class="{
                  'ext-table__num': col.numeric,
                }"
                :data-extra="col.extra"
                :aria-sort="ariaSort(col.key)"
              >
                <button
                  v-if="col.sortable"
                  type="button"
                  class="ext-bases__sort"
                  :title="col.hint"
                  @click="sortBy(col.key)"
                >
                  {{ col.label }}
                  <span class="ext-bases__arrow" aria-hidden="true">{{
                    arrow(col.key)
                  }}</span>
                </button>
                <span v-else>{{ col.label }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in rows"
              :key="row.base.name"
              class="ext-table__pick"
              tabindex="0"
              :data-on="row.base.name === detail?.base.name"
              @click="pick(row.base.name)"
              @keydown.enter.self="pick(row.base.name)"
            >
              <th scope="row">
                <span class="ext-cell-name">
                  <input
                    v-if="state.editingFilter"
                    type="checkbox"
                    :checked="selectedSet.has(row.base.name)"
                    :aria-label="
                      t('reference.bases.crafting.select', { name: row.label })
                    "
                    @change="toggleFilterBase(row.base.name)"
                  />
                  <img v-if="row.icon" :src="row.icon" alt="" loading="lazy" />
                  <span>
                    {{ row.label }}
                    <span
                      v-if="row.tag"
                      class="ext-bases__tag"
                      :class="`ext-bases__tag--${row.tag}`"
                      >{{ t(`reference.bases.tag.${row.tag}`) }}</span
                    >
                    <span
                      v-if="row.label !== row.base.name"
                      class="ext-bases__en"
                    >
                      {{ row.base.name }}
                    </span>
                    <span
                      v-if="
                        row.craftingPriority &&
                        (state.communityOnly || state.editingFilter)
                      "
                      class="ext-bases__en"
                    >
                      {{
                        t(`reference.bases.crafting.${row.craftingPriority}`)
                      }}
                    </span>
                  </span>
                </span>
              </th>
              <td class="ext-table__num">{{ row.base.level }}</td>
              <td class="ext-bases__req" data-extra>{{ row.requirements }}</td>
              <td
                v-for="(s, i) in columns"
                :key="s"
                class="ext-table__num"
                :data-extra="i >= MAIN_COLUMNS || undefined"
                :class="{ 'ext-bases__best': row.best.includes(s) }"
              >
                <template v-if="s === 'damage' && row.base.damage.length">
                  <span
                    v-for="d in row.base.damage"
                    :key="d.kind"
                    class="ext-bases__dmg"
                    :class="`ext-bases__dmg--${d.kind}`"
                    :title="t(`reference.bases.damage_kind.${d.kind}`)"
                    >{{ d.min }}–{{ d.max }}</span
                  >
                </template>
                <template v-else>{{ row.values[s] }}</template>
              </td>
              <td
                v-if="hasDiff"
                class="ext-table__num"
                :class="{
                  'ext-bases__up': row.diff > 0,
                  'ext-bases__down': row.diff < 0,
                }"
              >
                {{ row.diffText }}
              </td>
              <td v-if="showImplicit" class="ext-bases__implicit">
                <span v-for="(line, i) in row.implicits" :key="i">
                  {{ line.text }}
                  <span v-if="!line.translated" class="ext-bases__en">{{
                    t("crafting.mods.untranslated")
                  }}</span>
                </span>
                <span v-if="!row.implicits.length" class="ext-bases__muted-cell"
                  >–</span
                >
              </td>
              <td class="ext-bases__act">
                <BuyButton :item="row.base.name" kind="base" />
              </td>
            </tr>
          </tbody>
        </table>
        <template v-if="detail" #sheet>
          <ExtSheetHead
            :image="detail.icon"
            :title="detail.label"
            :note="
              [
                detail.label === detail.base.name ? '' : detail.base.name,
                t('reference.bases.detail_level', [
                  detail.base.level,
                  detail.requirements,
                ]),
              ]
                .filter(Boolean)
                .join(', ')
            "
          />
          <div v-if="detail.yours" class="ext-bases__versus">
            <div class="ext-part" data-tone="mine">
              <h4>{{ t("reference.bases.detail_yours") }}</h4>
              <img :src="detail.yours.icon" alt="" />
              <span>{{ detail.yours.name }}</span>
              <small v-if="!detail.lines.length">{{
                detail.yours.stats
              }}</small>
            </div>
            <div class="ext-part" data-tone="goal">
              <h4>{{ t("reference.bases.detail_this") }}</h4>
              <img :src="detail.icon" alt="" />
              <span>{{ detail.label }}</span>
            </div>
          </div>
          <section v-if="detail.lines.length" class="ext-part">
            <table class="ext-table">
              <thead v-if="detail.yours">
                <tr>
                  <th></th>
                  <th class="ext-table__num">
                    {{ t("reference.bases.detail_yours") }}
                  </th>
                  <th class="ext-table__num">
                    {{ t("reference.bases.detail_this") }}
                  </th>
                  <th class="ext-table__num">
                    {{ t("reference.bases.detail_change") }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="line in detail.lines" :key="line.stat">
                  <th scope="row">
                    {{ t(`reference.bases.stat.${line.stat}`) }}
                  </th>
                  <td
                    v-if="detail.yours"
                    class="ext-table__num ext-bases__muted-cell"
                  >
                    {{ line.yours }}
                  </td>
                  <td class="ext-table__num">{{ line.value }}</td>
                  <td
                    v-if="detail.yours"
                    class="ext-table__num"
                    :class="{
                      'ext-bases__up': line.sign > 0,
                      'ext-bases__down': line.sign < 0,
                    }"
                  >
                    {{ line.change }}
                  </td>
                </tr>
              </tbody>
            </table>
          </section>
          <section v-if="detail.implicits.length" class="ext-part">
            <h4>{{ t("reference.bases.implicit") }}</h4>
            <p v-for="(line, i) in detail.implicits" :key="i">
              {{ line.text }}
              <small v-if="!line.translated" class="ext-bases__muted-cell">{{
                t("crafting.mods.untranslated")
              }}</small>
            </p>
          </section>
          <BuildHint what="bases" />
          <section
            v-if="mine"
            class="ext-part"
            :data-tone="mine.next?.missing ? 'care' : 'soft'"
          >
            <template v-if="mine.next">
              <h4>
                {{ mine.next.title }}
                <small>{{ mine.title }}: {{ mine.name }}</small>
              </h4>
              <p>
                <button
                  type="button"
                  class="ext-link"
                  @click="opened = mine.next.ref"
                >
                  {{ mine.next.name }}
                </button>
                {{ mine.next.stats }}
              </p>
              <p v-if="mine.next.missing">
                <ExtIcon name="warning" /><span>{{ mine.next.missing }}</span>
              </p>
            </template>
            <h4 v-else>
              {{ mine.note }}
              <small>{{ mine.title }}: {{ mine.name }}</small>
            </h4>
          </section>
          <div class="ext-part ext-bases__detail-act">
            <BuyButton
              :item="detail.base.name"
              kind="base"
              :label="t('reference.bases.buy')"
            />
            <ExtButton
              v-if="detail.hasMods"
              small
              icon="list"
              :label="t('reference.bases.mods')"
              :hint="t('reference.bases.mods_hint')"
              @click="openMods(detail.base.name)"
            />
          </div>
        </template>
      </ExtCatalog>
    </template>
    <p v-else class="ext-bases__muted">{{ t("reference.loading") }}</p>
  </ExtWidgetLayout>
</template>

<script lang="ts">
import { computed, defineComponent, ref, toRef } from "vue";
import {
  isRunicVariant,
  sortBases,
  statColumns,
  type BaseItem,
  type BaseSortKey,
  type BaseStat,
} from "../../core/reference/bases";
import {
  matchesSearch,
  searchHaystack,
  searchTerms,
} from "../../core/crafting/guide-search";
import {
  loadCommunityCraftingBases,
  loadModTiers,
} from "../../adapters/ext-data/load-crafting-data";
import {
  itemIcon,
  localItemName,
  tierModText,
} from "../../adapters/ee2-data/crafting-text";
import BuildHint from "../missing/BuildHint.vue";
import GameDataStale from "../game-data/GameDataStale.vue";
import { intlLocale, useExtI18n } from "../i18n";
import GuideSearch from "../crafting/GuideSearch.vue";
import { useItemClassName } from "../crafting/item-classes";
import { showBaseInModsByBase } from "../crafting/mods-by-base-store";
import { useOpenWidget } from "../composables/use-open-widget";
import { basesState as state } from "./bases-store";
import { selectedBuild } from "../build-checker/selected-build";
import {
  baseOf,
  baseReport,
  baseScore,
  canWear,
  type BetterBase,
} from "../../core/build-checker/guide-hints";
import type { CommunityCraftingBases } from "../../core/reference/crafting-bases";
import { useToolStorage } from "../../adapters/host/tool-storage";
import CraftingBaseFilter from "./CraftingBaseFilter.vue";
import {
  ExtBanner,
  ExtButton,
  ExtCatalog,
  ExtEmptyState,
  ExtIcon,
  ExtSheetHead,
  ExtSwitch,
  ExtTabs,
  ExtWidgetLayout,
} from "../components";
import BuyButton from "../trade/BuyButton.vue";
import ItemClassPicker from "./ItemClassPicker.vue";
import { useBases, useWornPieces, type WornPiece } from "./use-worn-bases";

/** Colunas em que menor é melhor (o destaque vai para o menor valor). */
const LOWER_IS_BETTER = new Set<BaseStat>(["movement", "reload"]);
/** As partes do `subType` que têm nome no idioma da tela ("Armour/Evasion"). */
const PROFILE_STATS: Record<string, BaseStat> = {
  "Armour": "armour",
  "Evasion": "evasion",
  "Energy Shield": "energyShield",
  "Life": "life",
  "Mana": "mana",
};

/** Quantos números cabem na tabela da janela estreita. */
const MAIN_COLUMNS = 1;

/** Guia de bases: tabela por classe de item, ordenável, no idioma do jogo. */
export default defineComponent({
  name: "ExtBasesPanel",
  components: {
    BuildHint,
    ExtWidgetLayout,
    GameDataStale,
    ExtIcon,
    BuyButton,
    CraftingBaseFilter,
    ExtBanner,
    ExtButton,
    ExtCatalog,
    ExtEmptyState,
    ExtSheetHead,
    ExtSwitch,
    ExtTabs,
    GuideSearch,
    ItemClassPicker,
  },
  setup() {
    const { t, locale } = useExtI18n();
    const { bases: all, error } = useBases();
    const community = ref<CommunityCraftingBases>();
    const communityError = ref(false);
    const filterDraft = useToolStorage<{
      names: string[];
      level?: number | "";
    }>("crafting-base-filter", { names: [] });
    const query = toRef(state, "query");
    const modBases = ref<Set<string>>(new Set());
    const openWidget = useOpenWidget();
    const className = useItemClassName();

    loadModTiers()
      .then((r) =>
        r.map((d) => (modBases.value = new Set(Object.keys(d.bases)))),
      )
      // Sem os tiers, só some o atalho "Mods" de cada linha.
      .catch(() => undefined);
    loadCommunityCraftingBases().then((result) =>
      result.match(
        (catalog) => (community.value = catalog),
        () => (communityError.value = true),
      ),
    );

    const ofClass = computed(() =>
      all.value.filter((b) => b.type === state.itemClass),
    );
    const runicCount = computed(
      () => ofClass.value.filter((b) => isRunicVariant(b.name)).length,
    );
    // Build escolhida no verificador; sem ela, a tabela mostra tudo.
    const build = computed(() => selectedBuild.value?.character ?? null);
    const worn = useWornPieces();
    /** A peça clicada em "o que você usa"; sem clique, a primeira desta classe. */
    const piece = ref<WornPiece>();
    function pickClass(itemClass: string) {
      state.itemClass = itemClass;
      state.profile = undefined;
      state.query = "";
      // Coluna que a classe nova não tem deixaria a tabela sem ordem.
      state.sort = "level";
      state.direction = "desc";
    }
    const wornRow = computed(() => {
      const chosen =
        piece.value?.itemClass === state.itemClass
          ? piece.value
          : worn.value.find((p) => p.itemClass === state.itemClass);
      return chosen && build.value
        ? baseReport(build.value, all.value, selectedBuild.value?.slots).find(
            (row) => row.slot === chosen.slot,
          )
        : undefined;
    });
    /** A base que a pessoa veste nesta classe (única não conta: a base dela não se troca). */
    const current = computed(() => {
      const row = wornRow.value;
      if (row?.current) return row.current;
      return row?.item
        ? baseOf(row.item, new Map(all.value.map((b) => [b.name, b])))
        : undefined;
    });

    const profileLabel = (id: string) =>
      id
        .split("/")
        .map((part) => {
          const stat = PROFILE_STATS[part];
          return stat ? t(`reference.bases.stat.${stat}`) : part;
        })
        .join(" + ");
    const profiles = computed(() => [
      ...new Set(ofClass.value.flatMap((b) => b.subType ?? [])),
    ]);
    const profile = computed(() => {
      if (state.profile === null) return null;
      const wanted =
        state.profile ??
        (wornRow.value?.guideBase?.type === state.itemClass
          ? wornRow.value.guideBase.subType
          : current.value?.subType);
      return wanted && profiles.value.includes(wanted) ? wanted : null;
    });
    const profileTabs = computed(() => [
      { value: null, label: t("reference.bases.all_profiles") },
      ...profiles.value
        .map((id) => ({ value: id, label: profileLabel(id) }))
        .sort(
          (a, b) =>
            a.value.split("/").length - b.value.split("/").length ||
            a.label.localeCompare(b.label),
        ),
    ]);

    const wearHint = computed(() => {
      const c = build.value;
      if (!c) return "";
      const attrs = (
        [
          ["strength", "str"],
          ["dexterity", "dex"],
          ["intelligence", "int"],
        ] as const
      )
        .filter(([k]) => c.stats[k] !== undefined)
        .map(([k, a]) => `${c.stats[k]} ${t(`reference.bases.attr.${a}`)}`);
      return t("reference.bases.for_build_note", {
        limits: [
          t("reference.bases.for_build_level", [c.level]),
          ...attrs,
        ].join(" · "),
      });
    });
    const shown = computed(() => {
      const character = state.forBuild ? build.value : null;
      const ranks = state.communityOnly ? community.value?.ranks : undefined;
      return ofClass.value.filter(
        (base) =>
          base.name === current.value?.name ||
          ((state.runic || !isRunicVariant(base.name)) &&
            (!profile.value || base.subType === profile.value) &&
            (!character || canWear(base, character)) &&
            (!ranks || ranks.has(base.name))),
      );
    });
    function toggleMore() {
      state.more = !state.more;
      // Filtro escondido e ligado confunde: fechar desliga.
      if (!state.more) {
        state.runic = false;
        state.communityOnly = false;
        state.editingFilter = false;
      }
    }

    const both = (name: string) => {
      const local = localItemName(name);
      return local === name ? local : `${local} (${name})`;
    };
    function statsText(base: BaseItem): string {
      const parts = (["dps", "armour", "evasion", "energyShield"] as const)
        .filter((k) => base.stats[k] !== undefined)
        .map((k) => `${t(`reference.bases.stat.${k}`)} ${format(k, base)}`);
      return parts.length
        ? parts.join(", ")
        : base.implicits.map((line) => tierModText(line).text).join(", ");
    }
    function missingText({ missing }: BetterBase): string {
      const list = (["str", "dex", "int"] as const)
        .filter((k) => missing[k])
        .map((k) => `${missing[k]} ${t(`reference.bases.attr.${k}`)}`);
      return list.length
        ? t("build_checker.hints.attributes_missing", [list.join(", ")])
        : "";
    }
    /** A sua base e a próxima: a melhor que o nível já permite ou a que vem depois. */
    const mine = computed(() => {
      const row = wornRow.value;
      if (!row?.current) return undefined;
      const best = row.better[0];
      const next = best ?? row.next;
      return {
        title: t("reference.bases.yours", {
          slot: t(`build_checker.slot.${row.slot}`),
        }),
        name: both(row.current.name),
        icon: itemIcon(row.current.name),
        stats: statsText(row.current),
        note: t(
          row.state === "implicit"
            ? "reference.bases.implicit_only"
            : "reference.bases.already_best",
        ),
        next: next && {
          ref: next.base.name,
          now: Boolean(best),
          title: best
            ? t(
                row.otherProfile
                  ? "reference.bases.best_guide"
                  : "reference.bases.best_now",
              )
            : t("reference.bases.best_later", [next.base.level]),
          name: both(next.base.name),
          icon: itemIcon(next.base.name),
          stats: statsText(next.base),
          missing: best ? missingText(best) : "",
        },
      };
    });
    const columns = computed(() => statColumns(shown.value));

    const number = (n: number, digits = 2) =>
      new Intl.NumberFormat(intlLocale(locale.value), {
        maximumFractionDigits: digits,
      }).format(n);
    function format(stat: BaseStat, b: BaseItem): string {
      const v = b.stats[stat];
      if (v === undefined) return "–";
      switch (stat) {
        case "block":
        case "crit":
          return `${number(v)}%`;
        case "movement":
          return v ? `−${number(v)}%` : "0%";
        case "duration":
        case "reload":
          return `${number(v)} s`;
        case "charges":
          return b.chargesUsed !== null ? `${b.chargesUsed}/${v}` : `${v}`;
        default:
          return number(v, stat === "aps" ? 2 : 1);
      }
    }
    function requirements(b: BaseItem): string {
      const parts = (["str", "dex", "int"] as const)
        .filter((k) => b[k] > 0)
        .map((k) => `${b[k]} ${t(`reference.bases.attr.${k}`)}`);
      return parts.length ? parts.join(", ") : "–";
    }

    /** Melhor valor de cada coluna entre as bases mostradas. */
    const best = computed(() => {
      const out = new Map<BaseStat, number>();
      for (const s of columns.value) {
        const values = shown.value
          .map((b) => b.stats[s])
          .filter((v): v is number => v !== undefined);
        if (values.length > 1) {
          out.set(
            s,
            LOWER_IS_BETTER.has(s) ? Math.min(...values) : Math.max(...values),
          );
        }
      }
      return out;
    });

    /** Diferença do número que importa (DPS ou defesa) contra a base vestida. */
    const currentScore = computed(() =>
      current.value ? baseScore(current.value) : undefined,
    );
    /** Anel e amuleto só têm o implícito para comparar; nas outras ele fica na ficha. */
    const showImplicit = computed(() => columns.value.length < 2);
    const hasDiff = computed(() => currentScore.value !== undefined);
    function diffOf(base: BaseItem): { diff: number; diffText: string } {
      const score = baseScore(base);
      if (!currentScore.value || score === undefined)
        return { diff: 0, diffText: "–" };
      const diff = Math.round((score / currentScore.value - 1) * 100);
      if (base.name === current.value?.name) return { diff: 0, diffText: "–" };
      return {
        diff,
        diffText: `${diff > 0 ? "+" : diff < 0 ? "−" : ""}${Math.abs(diff)}%`,
      };
    }
    const isBetter = (base: BaseItem) =>
      build.value !== null &&
      base.subType === current.value?.subType &&
      canWear(base, build.value) &&
      diffOf(base).diff > 0;

    const terms = computed(() => searchTerms(query.value));
    const rows = computed(() => {
      const label = (b: BaseItem) => localItemName(b.name);
      return sortBases(shown.value, state.sort, state.direction, label)
        .map((base) => {
          const implicits = [...base.implicits, ...base.buffs].map(tierModText);
          const name = label(base);
          return {
            base,
            label: name,
            icon: itemIcon(base.name),
            requirements: requirements(base),
            values: Object.fromEntries(
              columns.value.map((s) => [s, format(s, base)]),
            ) as Record<BaseStat, string>,
            best: columns.value.filter(
              (s) =>
                base.stats[s] !== undefined &&
                best.value.get(s) === base.stats[s],
            ),
            implicits,
            hasMods: modBases.value.has(base.name),
            craftingPriority: community.value?.ranks.get(base.name),
            tag:
              current.value?.name === base.name
                ? ("current" as const)
                : isBetter(base)
                  ? ("better" as const)
                  : null,
            ...diffOf(base),
            haystack: searchHaystack([
              name,
              base.name,
              base.subType ?? "",
              ...base.implicits,
              ...implicits.map((l) => l.text),
            ]),
          };
        })
        .filter((row) => matchesSearch(row.haystack, terms.value));
    });
    /** A linha clicada; sem clique, a próxima base da pessoa, a que ela usa ou a primeira. */
    const opened = ref("");
    const open = ref(false);
    function pick(name: string) {
      opened.value = name;
      open.value = true;
    }
    const detail = computed(() => {
      const row =
        rows.value.find((r) => r.base.name === opened.value) ??
        rows.value.find((r) => r.base.name === mine.value?.next?.ref) ??
        rows.value.find((r) => r.tag === "current") ??
        rows.value[0];
      if (!row) return undefined;
      const yours =
        current.value && current.value.name !== row.base.name
          ? current.value
          : undefined;
      return {
        ...row,
        yours: yours && {
          name: localItemName(yours.name),
          icon: itemIcon(yours.name),
          stats: statsText(yours),
        },
        lines: columns.value
          .filter(
            (stat) =>
              row.base.stats[stat] !== undefined ||
              yours?.stats[stat] !== undefined,
          )
          .map((stat) => {
            const diff =
              (row.base.stats[stat] ?? 0) - (yours?.stats[stat] ?? 0);
            return {
              stat,
              value: row.values[stat],
              yours: yours ? format(stat, yours) : "",
              change: diff
                ? `${diff > 0 ? "+" : "−"}${number(Math.abs(diff))}`
                : t("reference.bases.same"),
              sign: yours
                ? Math.sign(LOWER_IS_BETTER.has(stat) ? -diff : diff)
                : 0,
            };
          }),
      };
    });
    const knownBases = computed(
      () => new Set(all.value.map((base) => base.name)),
    );
    const selectedBases = computed(() =>
      Array.isArray(filterDraft.value?.names)
        ? [
            ...new Set(
              filterDraft.value.names.filter((name) =>
                knownBases.value.has(name),
              ),
            ),
          ]
        : [],
    );
    const selectedSet = computed(() => new Set(selectedBases.value));
    const filterLevel = computed(
      () => filterDraft.value?.level ?? community.value?.itemLevel ?? "",
    );
    const suggestedBases = computed(() =>
      rows.value
        .filter(
          (row) =>
            row.craftingPriority && !selectedSet.value.has(row.base.name),
        )
        .map((row) => row.base.name),
    );
    const classLabel = computed(() => className(state.itemClass));
    const filterContext = computed(() => {
      if (!rows.value.length && !selectedBases.value.length) return null;
      const analysis = selectedBuild.value;
      return {
        itemClass: classLabel.value,
        minItemLevel: filterLevel.value,
        community: community.value?.source,
        selectedBases: selectedBases.value,
        build: analysis && {
          level: analysis.character.level,
          className: analysis.character.className,
          ascendancy: analysis.character.ascendancy,
          guide: analysis.slots,
        },
        candidates: [...rows.value]
          .sort(
            (a, b) =>
              Number(
                Boolean(
                  b.craftingPriority || selectedSet.value.has(b.base.name),
                ),
              ) -
              Number(
                Boolean(
                  a.craftingPriority || selectedSet.value.has(a.base.name),
                ),
              ),
          )
          .slice(0, 24)
          .map(({ base, craftingPriority }) => ({
            name: base.name,
            requiredCharacterLevel: base.level,
            stats: base.stats,
            implicits: base.implicits,
            communityPriority: craftingPriority,
          })),
      };
    });
    function setFilterBases(names: string[]) {
      filterDraft.value = { ...filterDraft.value, names };
    }
    function setFilterLevel(level: number | "") {
      filterDraft.value = { names: selectedBases.value, level };
    }
    function toggleFilterBase(name: string) {
      setFilterBases(
        selectedSet.value.has(name)
          ? selectedBases.value.filter((base) => base !== name)
          : [...selectedBases.value, name],
      );
    }
    function addSuggested() {
      setFilterBases([...selectedBases.value, ...suggestedBases.value]);
    }

    interface Header {
      key: string;
      label: string;
      sortable: boolean;
      numeric?: boolean;
      hint?: string;
      /** Some na janela estreita: o número está na ficha. */
      extra?: boolean;
    }
    const headers = computed((): Header[] => [
      { key: "name", label: t("reference.bases.base"), sortable: true },
      {
        key: "level",
        label: t("reference.bases.level"),
        sortable: true,
        numeric: true,
      },
      {
        key: "req",
        label: t("reference.bases.requires"),
        sortable: false,
        extra: true,
      },
      ...columns.value.map((s, i) => ({
        key: s,
        extra: i >= MAIN_COLUMNS || undefined,
        label: t(`reference.bases.stat.${s}`),
        hint: s === "movement" ? t("reference.bases.movement_hint") : undefined,
        sortable: true,
        numeric: true,
      })),
      ...(hasDiff.value
        ? [
            {
              key: "diff",
              label: t("reference.bases.diff"),
              hint: t("reference.bases.diff_hint"),
              sortable: false,
              numeric: true,
            },
          ]
        : []),
      ...(showImplicit.value
        ? [
            {
              key: "implicit",
              label: t("reference.bases.implicit"),
              sortable: false,
            },
          ]
        : []),
      { key: "act", label: "", sortable: false },
    ]);

    function sortBy(key: string) {
      const k = key as BaseSortKey;
      if (state.sort === k) {
        state.direction = state.direction === "asc" ? "desc" : "asc";
      } else {
        state.sort = k;
        // Números começam do maior; nível e nome, do menor.
        state.direction = k === "level" || k === "name" ? "asc" : "desc";
      }
    }
    const arrow = (key: string) =>
      state.sort === key ? (state.direction === "asc" ? "▲" : "▼") : "";
    const ariaSort = (key: string) =>
      state.sort === key
        ? state.direction === "asc"
          ? "ascending"
          : "descending"
        : undefined;

    function openMods(base: string) {
      showBaseInModsByBase(base);
      openWidget?.("ext-mods-by-base");
    }

    return {
      t,
      all,
      error,
      state,
      query,
      runicCount,
      columns,
      headers,
      rows,
      opened,
      open,
      pick,
      showImplicit,
      detail,
      sortBy,
      arrow,
      ariaSort,
      openMods,
      build,
      piece,
      pickClass,
      mine,
      profile,
      profiles,
      profileTabs,
      wearHint,
      hasDiff,
      MAIN_COLUMNS,
      toggleMore,
      community,
      communityError,
      selectedBases,
      selectedSet,
      filterLevel,
      filterContext,
      classLabel,
      suggestedBases,
      setFilterLevel,
      setFilterBases,
      toggleFilterBase,
      addSuggested,
    };
  },
});
</script>

<style scoped>
.ext-bases {
  padding: var(--ext-window-pad);
  background: var(--ext-panel-surface);
  font-size: 0.875rem;
}
.ext-bases__up {
  color: var(--ext-verdict-run) !important;
}
.ext-bases__down {
  color: var(--ext-verdict-skip) !important;
}
.ext-bases__tag {
  margin-left: var(--ext-space-2);
  padding: 0 0.375rem;
  border: 1px solid var(--ext-line);
  border-radius: 3px;
  font-size: 0.75rem;
  font-weight: normal;
  white-space: nowrap;
}
.ext-bases__tag--current,
.ext-bases__tag--better {
  border-color: var(--ext-gold);
  color: var(--ext-gold);
}
.ext-bases__muted {
  margin: var(--ext-space-1) 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-bases__error {
  color: var(--ext-verdict-skip);
}
.ext-bases__check {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  color: var(--ext-ink);
}
.ext-bases__sort {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.ext-bases__sort:hover,
.ext-bases__sort:focus-visible {
  color: var(--ext-gold);
}
.ext-bases__arrow {
  display: inline-block;
  width: 0.75rem;
  color: var(--ext-gold);
  font-size: 0.625rem;
}
.ext-bases__en {
  display: block;
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-bases__implicit .ext-bases__en {
  display: inline;
  margin-left: var(--ext-space-1);
}
.ext-bases__req {
  white-space: nowrap;
  color: var(--ext-muted);
}
.ext-bases__best {
  color: var(--ext-gold) !important;
}
.ext-bases__dmg + .ext-bases__dmg {
  margin-left: var(--ext-space-2);
}
.ext-bases__dmg--fire {
  color: #e8734f;
}
.ext-bases__dmg--cold {
  color: #7fb2e5;
}
.ext-bases__dmg--lightning {
  color: #e9d36a;
}
.ext-bases__dmg--chaos {
  color: #c07ad6;
}
.ext-bases__implicit span {
  display: block;
}
.ext-bases__muted-cell {
  color: var(--ext-muted);
}
@container (max-width: 46rem) {
  .ext-bases__table [data-extra] {
    display: none;
  }
}
.ext-bases__versus {
  display: grid;
  grid-template-columns: 1fr 1fr;
  text-align: center;
}
.ext-bases__versus > .ext-part {
  justify-items: center;
}
.ext-bases__versus img {
  width: 4rem;
  height: 4.5rem;
  object-fit: contain;
  filter: brightness(1.25);
}
.ext-bases__versus small {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-bases__detail-act {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
.ext-bases__table .ext-bases__act {
  white-space: nowrap;
  text-align: right;
}
</style>
