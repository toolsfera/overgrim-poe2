<template>
  <AppWidgetLayout class="ext-theme ext-look" @keydown="onKey">
    <template #header>
      <AppWindowBanner
        art="lookup"
        :title="t('lookup.name')"
        :intro="t('lookup.intro')"
      >
        <template #aside>
          <AppHotkeyLink :hotkey="hotkey" widget-type="ext-lookup" />
        </template>
      </AppWindowBanner>
    </template>

    <template #toolbar>
      <AppInput
        ref="input"
        v-model="state.query"
        class="ext-look__input"
        type="search"
        :placeholder="t('lookup.placeholder')"
        :aria-label="t('lookup.placeholder')"
        role="combobox"
        aria-autocomplete="list"
        :aria-expanded="results.length > 0"
        aria-controls="ext-look-results"
        :aria-activedescendant="
          results.length ? `ext-look-${active}` : undefined
        "
        autocomplete="off"
      />
    </template>

    <p v-if="!ready" class="ext-look__muted">{{ t("reference.loading") }}</p>

    <!-- Nada digitado: de onde partir, em vez de uma caixa vazia. -->
    <template v-else-if="!state.query.trim()">
      <AppTopicBand v-if="recent.length" :title="t('lookup.recent')">
        <div class="ext-look__chips">
          <button
            v-for="row in recent"
            :key="`${row.kind}:${row.id}`"
            type="button"
            class="ext-look__thing"
            @click="search(row.label)"
          >
            <img v-if="row.icon" :src="row.icon" alt="" />
            {{ row.label }}
          </button>
        </div>
      </AppTopicBand>
      <AppTopicBand
        v-if="fromBuild.length"
        :title="t('lookup.from_build')"
        :note="t('lookup.from_build_note')"
      >
        <div class="ext-look__chips">
          <button
            v-for="row in fromBuild"
            :key="`${row.kind}:${row.id}`"
            type="button"
            class="ext-look__thing"
            @click="search(row.label)"
          >
            <img v-if="row.icon" :src="row.icon" alt="" />
            {{ row.label }}
          </button>
        </div>
      </AppTopicBand>
      <AppTopicBand :title="t('lookup.try')" :note="t('lookup.try_note')">
        <div class="ext-look__examples">
          <AppButton
            v-for="n in EXAMPLES"
            :key="n"
            icon="search"
            :label="t(`lookup.example.${n}`)"
            @click="search(t(`lookup.example.${n}`))"
          />
        </div>
      </AppTopicBand>
      <AppTopicBand v-if="openWidget" :title="t('lookup.guides')">
        <div class="ext-look__guides">
          <button
            v-for="guide in guides"
            :key="guide.widget"
            type="button"
            class="ext-look__guide"
            :style="{ '--art': `var(--ext-banner-${guide.art})` }"
            @click="openWidget?.(guide.widget)"
          >
            <AppItemSlot size="3rem" :image="guide.image" icon="book" />
            <span>
              {{ guide.label }}
              <small>{{ t("lookup.count", [guide.count]) }}</small>
            </span>
          </button>
        </div>
      </AppTopicBand>
    </template>

    <template v-else>
      <AppTabs v-if="kindTabs.length > 2" v-model="kind" :tabs="kindTabs" />
      <AppEmptyState
        v-if="!results.length"
        scene="search"
        :headline="t('empty_state.search_headline')"
        :title="t('guides.no_results', [state.query.trim()])"
        :description="t('empty_state.search_description')"
      >
        <AppButton
          small
          variant="ghost"
          icon="close"
          :label="t('empty_state.clear_search')"
          @click="state.query = ''"
        />
      </AppEmptyState>
      <AppCatalogLayout v-else v-model:open="sheetOpen">
        <table class="ext-table ext-look__table">
          <thead>
            <tr>
              <th>{{ t("lookup.col_name") }}</th>
              <th data-extra>{{ t("lookup.col_kind") }}</th>
              <th data-extra>{{ t("lookup.col_match") }}</th>
              <th class="ext-table__num">{{ t("uniques.col_price") }}</th>
            </tr>
          </thead>
          <tbody id="ext-look-results" role="listbox">
            <tr
              v-for="(row, i) in results"
              :id="`ext-look-${i}`"
              :key="`${row.kind}:${row.id}`"
              role="option"
              class="ext-table__pick"
              :aria-selected="i === active"
              :data-on="i === active || undefined"
              @click="choose(i)"
              @dblclick="open(row)"
            >
              <th scope="row">
                <span class="ext-cell-name">
                  <img v-if="row.icon" :src="row.icon" alt="" loading="lazy" />
                  <span>
                    <span :data-unique="row.kind === 'unique' || undefined">{{
                      row.label
                    }}</span>
                    <small v-if="row.label !== row.id">{{ row.id }}</small>
                  </span>
                </span>
              </th>
              <td class="ext-look__muted" data-extra>{{ kindOf(row) }}</td>
              <td data-extra>{{ matchOf(row) }}</td>
              <td class="ext-table__num">
                <PriceTag :divines="priceOf(row)" />
              </td>
            </tr>
          </tbody>
        </table>
        <!-- A resposta aqui mesmo: só abre outra janela quem quer mais. -->
        <template v-if="current" #sheet>
          <AppDetailHeader
            :image="current.icon"
            :title="current.label"
            :unique="current.kind === 'unique'"
            :note="
              [current.label === current.id ? '' : current.id, kindOf(current)]
                .filter(Boolean)
                .join(', ')
            "
          >
            <template v-if="priceOf(current)" #actions>
              <PriceTag :divines="priceOf(current)" />
            </template>
          </AppDetailHeader>
          <section v-if="lines.length" class="ext-part">
            <ul class="ext-look__lines">
              <li v-for="line in lines" :key="line">{{ line }}</li>
            </ul>
          </section>
          <div class="ext-part ext-look__actions">
            <BuyButton
              v-if="buyKind(current.kind)"
              :item="current.id"
              :kind="buyKind(current.kind)"
              :label="t('build_checker.gear.buy_unique')"
            />
            <AppButton
              v-if="openWidget"
              small
              icon="external"
              :label="t(`lookup.open.${current.kind}`)"
              @click="open(current)"
            />
          </div>
        </template>
      </AppCatalogLayout>
    </template>
  </AppWidgetLayout>
</template>

<script lang="ts">
import {
  computed,
  defineComponent,
  nextTick,
  onMounted,
  ref,
  watch,
} from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import { usePoeninja } from "../../adapters/ee2/prices";
import type { BuyKind } from "../../core/trade/buy-query";
import {
  LOOKUP_KINDS,
  searchLookup,
  type LookupKind,
} from "../../core/lookup/lookup";
import {
  matchesSearch,
  searchHaystack,
  searchTerms,
} from "../../core/crafting/guide-search";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { uniquesOfBuild } from "../../adapters/ee2-data/build-filter";
import { priceByName } from "../../adapters/ee2-data/known-uniques";
import { useToolStorage } from "../../adapters/host/tool-storage";
import { selectedBuild } from "../build-checker/selected-build";
import { useExtI18n } from "../i18n";
import { useItemClassName } from "../crafting/item-classes";
import { widgetImage } from "../dock/widget-icons";
import { useGemTagName } from "../reference/gem-tags";
import { useOpenWidget } from "../composables/use-open-widget";
import { useLookupIndex, type LookupRow } from "./use-lookup-index";
import { GUIDE_WIDGET, prepareGuide } from "./open-in-guide";
import { lookupState as state } from "./lookup-store";
import PriceTag from "../pricing/PriceTag.vue";
import BuyButton from "../trade/BuyButton.vue";
import {
  AppTopicBand,
  AppWindowBanner,
  AppButton,
  AppCatalogLayout,
  AppHotkeyLink,
  AppInput,
  AppEmptyState,
  AppDetailHeader,
  AppItemSlot,
  AppTabs,
  AppWidgetLayout,
} from "../components";

const EXAMPLES = ["mod", "gem", "area", "effect"] as const;
const MAX_RECENT = 8;
const MAX_FROM_BUILD = 12;
const MAX_RESULTS = 30;
/** Todos os que casam, para contar por tipo; na tela entram só os primeiros. */
const COUNT_LIMIT = 2000;
const BUYABLE: Partial<Record<LookupKind, BuyKind>> = {
  unique: "unique",
  gem: "gem",
  base: "base",
  essence: "item",
  omen: "item",
  augment: "item",
};
const PRICE_NS: Partial<Record<LookupKind, "ITEM" | "GEM" | "UNIQUE">> = {
  unique: "UNIQUE",
  essence: "ITEM",
  omen: "ITEM",
  augment: "ITEM",
};

/**
 * Procurar tudo: acha qualquer coisa do jogo pelo nome ou pelo que ela faz e responde ali mesmo o
 * que é, quanto custa e onde ver mais.
 */
export default defineComponent({
  name: "ExtLookupPanel",
  components: {
    AppWidgetLayout,
    BuyButton,
    AppTopicBand,
    AppWindowBanner,
    AppButton,
    AppCatalogLayout,
    AppEmptyState,
    AppHotkeyLink,
    AppInput,
    AppDetailHeader,
    AppItemSlot,
    AppTabs,
    PriceTag,
  },
  setup() {
    const { t } = useExtI18n();
    const className = useItemClassName();
    const { rows, ready } = useLookupIndex({
      className,
      tagName: useGemTagName(),
      actLabel: (act) => t("reference.campaign.act", [act]),
      slotName: (slot) =>
        t(`crafting.augments.slot.${slot.replace(/ /g, "_")}`),
    });
    const openWidget = useOpenWidget();
    const input = ref<HTMLInputElement | null>(null);
    const active = ref(0);
    const kind = ref<LookupKind | null>(null);
    usePoeninja().queuePricesFetch();

    const found = computed(() =>
      searchLookup(rows.value, state.query, COUNT_LIMIT),
    );
    const kindTabs = computed(() => [
      { value: null, label: t("lookup.all"), count: found.value.length },
      ...LOOKUP_KINDS.map((id) => ({
        value: id,
        label: t(`lookup.kinds_plural.${id}`),
        count: found.value.filter((row) => row.kind === id).length,
      })).filter((tab) => tab.count),
    ]);
    const results = computed(() =>
      found.value
        .filter((row) => !kind.value || row.kind === kind.value)
        .slice(0, MAX_RESULTS),
    );
    watch(
      () => state.query,
      () => (kind.value = null),
    );
    watch(results, () => (active.value = 0));
    const current = computed(() => results.value[active.value]);
    const lines = computed(() => current.value?.lines() ?? []);
    const sheetOpen = ref(false);
    function choose(i: number) {
      active.value = i;
      sheetOpen.value = true;
    }
    const kindOf = (row: LookupRow) =>
      [t(`lookup.kinds.${row.kind}`), row.detail].filter(Boolean).join(", ");
    /** Achado pelo que faz, e não pelo nome: a linha do texto que bateu. */
    function matchOf(row: LookupRow): string {
      const terms = searchTerms(state.query);
      if (matchesSearch(searchHaystack([row.label, row.id]), terms)) return "";
      return (
        row
          .lines()
          .find((line) => matchesSearch(searchHaystack([line]), terms)) ?? ""
      );
    }

    function focusInput() {
      nextTick(() => {
        input.value?.focus();
        input.value?.select();
      }).catch(() => undefined);
    }
    onMounted(focusInput);
    watch(() => state.focusTick, focusInput);
    function search(query: string) {
      state.query = query;
      focusInput();
    }

    const byKey = computed(
      () => new Map(rows.value.map((row) => [`${row.kind}:${row.id}`, row])),
    );
    const pick = (keys: readonly string[]) =>
      keys.flatMap((key) => byKey.value.get(key) ?? []);

    const recentKeys = useToolStorage<string[]>("lookup-recent", []);
    const recent = computed(() =>
      pick(Array.isArray(recentKeys.value) ? recentKeys.value : []),
    );
    const fromBuild = computed(() => {
      const build = selectedBuild.value;
      if (!build) return [];
      const skills = build.character.skills
        .filter((group) => group.enabled)
        .flatMap((group) => group.gems.find((gem) => !gem.isSupport) ?? []);
      return pick([
        ...new Set([
          ...uniquesOfBuild(build).map((name) => `unique:${name}`),
          ...skills.map((gem) => `gem:${gem.name.split(": ")[0]}`),
        ]),
      ]).slice(0, MAX_FROM_BUILD);
    });
    const guides = computed(() =>
      LOOKUP_KINDS.map((id) => ({
        widget: GUIDE_WIDGET[id],
        label: t(`lookup.kinds_plural.${id}`),
        image: widgetImage(GUIDE_WIDGET[id]),
        // A arte da faixa de cada guia tem o nome do tipo da janela.
        art: GUIDE_WIDGET[id].replace("ext-", ""),
        count: rows.value.filter((row) => row.kind === id).length,
      })),
    );

    function open(row: LookupRow) {
      const key = `${row.kind}:${row.id}`;
      recentKeys.value = [
        key,
        ...(recentKeys.value ?? []).filter((other) => other !== key),
      ].slice(0, MAX_RECENT);
      openWidget?.(prepareGuide(row));
    }

    function priceOf(row: LookupRow): number | undefined {
      const ns = PRICE_NS[row.kind];
      return ns && priceByName(ns, row.id);
    }

    function onKey(e: KeyboardEvent) {
      const n = results.value.length;
      if (e.key === "ArrowDown" && n) {
        active.value = (active.value + 1) % n;
        e.preventDefault();
      } else if (e.key === "ArrowUp" && n) {
        active.value = (active.value - 1 + n) % n;
        e.preventDefault();
      } else if (
        e.key === "Enter" &&
        n &&
        e.target instanceof HTMLInputElement
      ) {
        open(results.value[active.value]);
        e.preventDefault();
      } else if (e.key === "Escape" && state.query) {
        state.query = "";
        e.preventDefault();
      }
    }

    const hotkey = computed(() => getAddonSettings(AppConfig()).lookup.hotkey);
    return {
      t,
      state,
      input,
      ready,
      results,
      active,
      kind,
      kindTabs,
      lines,
      current,
      sheetOpen,
      choose,
      kindOf,
      matchOf,
      EXAMPLES,
      recent,
      fromBuild,
      guides,
      search,
      open,
      openWidget,
      buyKind: (id: LookupKind) => BUYABLE[id],
      priceOf,
      onKey,
      hotkey,
    };
  },
});
</script>

<style scoped>
.ext-look {
  padding: var(--ext-window-pad);
  background: var(--ext-panel-surface);
}
.ext-look__muted {
  color: var(--ext-muted);
}
.ext-look__input {
  width: 100%;
  font-size: 1.125rem;
}
.ext-look__chips {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr));
  gap: var(--ext-space-2);
}
.ext-look__thing {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-space-2) var(--ext-space-3);
  border-radius: var(--ext-radius);
  background: var(--ext-cell);
  color: var(--ext-ink);
  text-align: start;
}
.ext-look__thing:hover {
  background: var(--ext-hover);
}
.ext-look__thing img {
  flex: none;
  width: 2rem;
  height: 2rem;
  object-fit: contain;
}
.ext-look__examples,
.ext-look__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
.ext-look__guides {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
  gap: var(--ext-space-3);
}
/* Cada guia mostra a pintura da janela dele. */
.ext-look__guide {
  position: relative;
  isolation: isolate;
  display: flex;
  min-height: 6.5rem;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-space-3);
  border: 1px solid transparent;
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  text-align: start;
  overflow: hidden;
}
.ext-look__guide:hover {
  border-color: var(--ext-gold);
  color: var(--ext-gold);
}
.ext-look__guide::before {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--art) right center / cover no-repeat;
  mask-image: linear-gradient(to right, transparent 20%, #000 75%);
  opacity: 0.75;
  content: "";
}
.ext-look__guide > span:last-child {
  display: grid;
  font: normal 1.125rem/1.35 var(--ext-font-display);
}
.ext-look__guide small {
  color: var(--ext-muted);
  font: var(--ext-text-sm) var(--ext-font-body);
}
.ext-look__table [data-unique] {
  color: var(--ext-rarity-unique);
}
@container (max-width: 40rem) {
  .ext-look__table [data-extra] {
    display: none;
  }
}
.ext-look__lines {
  display: grid;
  gap: var(--ext-space-2);
}
</style>
