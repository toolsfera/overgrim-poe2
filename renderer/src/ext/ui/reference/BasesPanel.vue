<template>
  <div class="ext-theme ext-bases">
    <ExtBanner
      art="bases"
      :title="t('reference.bases.name')"
      :intro="t('reference.bases.intro')"
    />
    <GameDataStale />

    <p v-if="error" class="ext-bases__error">
      {{ t("reference.load_error", [error]) }}
    </p>
    <template v-else-if="all.length">
      <ItemClassPicker
        :model-value="state.itemClass"
        :base="piece?.base"
        @update:model-value="pickClass"
        @piece="piece = $event"
      />

      <!-- A peça da pessoa e o próximo passo, antes da tabela inteira. -->
      <section v-if="mine" class="ext-bases__mine">
        <div class="ext-bases__side">
          <ExtSlot size="3rem" :image="mine.icon" icon="armour" />
          <span>
            <span class="ext-bases__label">{{ mine.title }}</span>
            <strong>{{ mine.name }}</strong>
            <span class="ext-bases__muted-cell">{{ mine.stats }}</span>
          </span>
        </div>
        <template v-if="mine.next">
          <ExtIcon name="arrow-right" />
          <div class="ext-bases__side">
            <ExtSlot size="3rem" :image="mine.next.icon" icon="armour" />
            <span>
              <span class="ext-bases__label">{{ mine.next.title }}</span>
              <strong>{{ mine.next.name }}</strong>
              <span class="ext-bases__muted-cell">{{ mine.next.stats }}</span>
              <span v-if="mine.next.missing" class="ext-bases__warn">{{
                mine.next.missing
              }}</span>
            </span>
          </div>
          <BuyButton v-if="mine.next.now" :item="mine.next.ref" kind="base" />
        </template>
        <span v-else class="ext-bases__muted-cell">{{ mine.note }}</span>
      </section>

      <div class="ext-bases__controls">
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
      </div>
      <div v-if="state.more" class="ext-bases__controls ext-bases__more">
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

      <GuideSearch v-model="query" guide="bases" :results="rows.length" />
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
      <div
        v-else
        class="ext-bases__layout"
        :class="{ 'ext-bases__layout--many': headers.length > 6 }"
      >
        <table class="ext-table ext-bases__table">
          <thead>
            <tr>
              <th
                v-for="col in headers"
                :key="col.key"
                :class="{
                  'ext-table__num': col.numeric,
                  'ext-bases__implicit-head': col.key === 'implicit',
                }"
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
              :data-on="row.base.name === detail?.base.name"
              @click="opened = row.base.name"
            >
              <th scope="row">
                <span class="ext-bases__name">
                  <input
                    v-if="state.editingFilter"
                    type="checkbox"
                    :checked="selectedSet.has(row.base.name)"
                    :aria-label="
                      t('reference.bases.crafting.select', { name: row.label })
                    "
                    @change="toggleFilterBase(row.base.name)"
                  />
                  <img
                    v-if="row.icon"
                    :src="row.icon"
                    alt=""
                    class="ext-bases__icon"
                    loading="lazy"
                  />
                  <span
                    v-else
                    class="ext-bases__icon"
                    aria-hidden="true"
                  ></span>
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
              <td class="ext-bases__req">{{ row.requirements }}</td>
              <td
                v-for="s in columns"
                :key="s"
                class="ext-table__num"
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
              <td class="ext-bases__implicit">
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
                <ExtButton
                  v-if="row.hasMods"
                  small
                  variant="ghost"
                  icon="list"
                  :label="t('reference.bases.mods')"
                  :hint="t('reference.bases.mods_hint')"
                  @click="openMods(row.base.name)"
                />
                <BuyButton :item="row.base.name" kind="base" />
              </td>
            </tr>
          </tbody>
        </table>
        <!-- A base escolhida, com a arte grande e a conta contra a sua. -->
        <aside v-if="detail" class="ext-bases__detail">
          <div class="ext-bases__side">
            <ExtSlot size="6rem" :image="detail.icon" icon="armour" />
            <span>
              <strong class="ext-bases__title">{{ detail.label }}</strong>
              <span
                v-if="detail.label !== detail.base.name"
                class="ext-bases__muted-cell"
                >{{ detail.base.name }}</span
              >
              <span class="ext-bases__muted-cell">{{
                t("reference.bases.detail_level", [
                  detail.base.level,
                  detail.requirements,
                ])
              }}</span>
            </span>
          </div>
          <table class="ext-table">
            <thead v-if="detail.versus">
              <tr>
                <th></th>
                <th class="ext-table__num">
                  {{ t("reference.bases.detail_this") }}
                </th>
                <th class="ext-table__num">
                  {{ t("reference.bases.detail_yours") }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="line in detail.lines" :key="line.stat">
                <th scope="row">
                  {{ t(`reference.bases.stat.${line.stat}`) }}
                </th>
                <td
                  class="ext-table__num"
                  :class="{
                    'ext-bases__up': line.sign > 0,
                    'ext-bases__down': line.sign < 0,
                  }"
                >
                  {{ line.value }}
                </td>
                <td
                  v-if="detail.versus"
                  class="ext-table__num ext-bases__muted-cell"
                >
                  {{ line.yours }}
                </td>
              </tr>
            </tbody>
          </table>
          <p v-for="(line, i) in detail.implicits" :key="i">{{ line.text }}</p>
          <div class="ext-bases__detail-act">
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
        </aside>
      </div>
    </template>
    <p v-else class="ext-bases__muted">{{ t("reference.loading") }}</p>
  </div>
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
  ExtEmptyState,
  ExtIcon,
  ExtSlot,
  ExtSwitch,
  ExtTabs,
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

/** Guia de bases: tabela por classe de item, ordenável, no idioma do jogo. */
export default defineComponent({
  name: "ExtBasesPanel",
  components: {
    GameDataStale,
    ExtIcon,
    BuyButton,
    CraftingBaseFilter,
    ExtBanner,
    ExtButton,
    ExtEmptyState,
    ExtSlot,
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
        versus: Boolean(yours),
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
    }
    const headers = computed((): Header[] => [
      { key: "name", label: t("reference.bases.base"), sortable: true },
      {
        key: "level",
        label: t("reference.bases.level"),
        sortable: true,
        numeric: true,
      },
      { key: "req", label: t("reference.bases.requires"), sortable: false },
      ...columns.value.map((s) => ({
        key: s,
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
      {
        key: "implicit",
        label: t("reference.bases.implicit"),
        sortable: false,
      },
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
  container-type: inline-size;
  padding: var(--ext-space-3);
  background: var(--ext-panel-surface);
  font-size: 0.875rem;
}
.ext-bases__mine {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-3) var(--ext-space-4);
  margin: var(--ext-space-3) 0;
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-bases__mine > i {
  color: var(--ext-gold);
}
.ext-bases__side {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-bases__side > span:last-child {
  display: grid;
  line-height: 1.35;
}
.ext-bases__label {
  color: var(--ext-gold);
  font-size: 0.8125rem;
}
.ext-bases__warn {
  color: var(--ext-verdict-caution);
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
/* A base que a build usa: fundo aceso e barra dourada, como no guia de mods. */
.ext-bases__muted {
  margin: var(--ext-space-1) 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-bases__error {
  color: var(--ext-verdict-skip);
}
.ext-bases__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-3);
  margin: var(--ext-space-2) 0;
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
.ext-bases__name {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-bases__icon {
  width: 2rem;
  height: 2rem;
  object-fit: contain;
  flex: none;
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
.ext-bases__layout {
  display: grid;
  align-items: start;
  gap: var(--ext-space-3);
}
.ext-bases__detail {
  display: none;
  margin-top: var(--ext-space-2);
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-bases__detail p {
  margin: 0;
}
.ext-bases__title {
  color: var(--ext-gold);
  font: normal var(--ext-text-hero) var(--ext-font-display);
}
.ext-bases__detail-act {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
.ext-bases__layout--many .ext-bases__table > thead th {
  vertical-align: bottom;
  white-space: normal;
}
.ext-bases__layout--many .ext-bases__arrow:empty {
  display: none;
}
/* Com espaço, a ficha fica ao lado e acompanha a rolagem. */
@container (min-width: 72rem) {
  .ext-bases__layout {
    grid-template-columns: minmax(0, 1fr) 20rem;
  }
  /* Tabela com muitas colunas: o implícito fica só na ficha, senão ela passa por baixo dela. */
  .ext-bases__layout--many
    :is(.ext-bases__implicit, .ext-bases__implicit-head) {
    display: none;
  }
  .ext-bases__detail {
    position: sticky;
    top: calc(var(--ext-sticky-top) + var(--ext-space-2));
    display: grid;
  }
}
.ext-bases__table .ext-bases__act {
  white-space: nowrap;
  text-align: right;
}
</style>
