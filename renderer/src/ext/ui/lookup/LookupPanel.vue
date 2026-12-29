<template>
  <ExtWidgetLayout class="ext-theme ext-look" @keydown="onKey">
    <template #header>
      <ExtBanner
        art="lookup"
        :title="t('lookup.name')"
        :intro="t('lookup.intro')"
      >
        <template #aside>
          <ExtHotkeyLink :hotkey="hotkey" widget-type="ext-lookup" />
        </template>
      </ExtBanner>
    </template>

    <template #toolbar>
      <ExtInput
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
    <div v-else-if="!state.query.trim()" class="ext-look__start">
      <section v-if="recent.length">
        <h3>{{ t("lookup.recent") }}</h3>
        <div class="ext-look__chips">
          <button
            v-for="row in recent"
            :key="`${row.kind}:${row.id}`"
            type="button"
            class="ext-chip"
            @click="search(row.label)"
          >
            <img v-if="row.icon" :src="row.icon" alt="" />
            {{ row.label }}
          </button>
        </div>
      </section>
      <section v-if="fromBuild.length">
        <h3>{{ t("lookup.from_build") }}</h3>
        <div class="ext-look__chips">
          <button
            v-for="row in fromBuild"
            :key="`${row.kind}:${row.id}`"
            type="button"
            class="ext-chip"
            @click="search(row.label)"
          >
            <img v-if="row.icon" :src="row.icon" alt="" />
            {{ row.label }}
          </button>
        </div>
      </section>
      <section>
        <h3>{{ t("lookup.try") }}</h3>
        <div class="ext-look__chips">
          <button
            v-for="n in EXAMPLES"
            :key="n"
            type="button"
            class="ext-chip"
            @click="search(t(`lookup.example.${n}`))"
          >
            <ExtIcon name="search" />
            {{ t(`lookup.example.${n}`) }}
          </button>
        </div>
      </section>
      <section v-if="openWidget" class="ext-look__all">
        <h3>{{ t("lookup.guides") }}</h3>
        <div class="ext-look__guides">
          <button
            v-for="guide in guides"
            :key="guide.widget"
            type="button"
            class="ext-look__guide"
            :style="{ '--art': `var(--ext-banner-${guide.art})` }"
            @click="openWidget?.(guide.widget)"
          >
            <ExtSlot size="3rem" :image="guide.image" icon="book" />
            <span>
              {{ guide.label }}
              <small>{{ t("lookup.count", [guide.count]) }}</small>
            </span>
          </button>
        </div>
      </section>
    </div>

    <template v-else>
      <ExtTabs v-if="kindTabs.length > 2" v-model="kind" :tabs="kindTabs" />
      <ExtEmptyState
        v-if="!results.length"
        scene="search"
        :headline="t('empty_state.search_headline')"
        :title="t('guides.no_results', [state.query.trim()])"
        :description="t('empty_state.search_description')"
      >
        <ExtButton
          small
          variant="ghost"
          icon="close"
          :label="t('empty_state.clear_search')"
          @click="state.query = ''"
        />
      </ExtEmptyState>
      <ul
        v-else
        id="ext-look-results"
        class="ext-list ext-look__list"
        role="listbox"
      >
        <li
          v-for="(row, i) in results"
          :id="`ext-look-${i}`"
          :key="`${row.kind}:${row.id}`"
          role="option"
          :aria-selected="i === active"
          class="ext-look__row"
          @click="active = i"
          @dblclick="open(row)"
        >
          <ExtSlot
            :size="i === active ? '3.5rem' : '2.5rem'"
            :image="row.icon"
            :icon="row.kind === 'area' ? 'map' : 'gem'"
          />
          <div class="ext-look__text">
            <span class="ext-look__label">
              {{ row.label }}
              <span v-if="row.label !== row.id" class="ext-look__muted">{{
                row.id
              }}</span>
            </span>
            <span class="ext-look__muted">
              {{
                [t(`lookup.kinds.${row.kind}`), row.detail]
                  .filter(Boolean)
                  .join(" · ")
              }}
            </span>
            <!-- A resposta aqui mesmo: só abre outra janela quem quer mais. -->
            <template v-if="i === active">
              <ul v-if="lines.length" class="ext-look__lines">
                <li v-for="line in lines.slice(0, MAX_LINES)" :key="line">
                  {{ line }}
                </li>
                <li v-if="lines.length > MAX_LINES" class="ext-look__muted">
                  {{ t("lookup.more_lines", [lines.length - MAX_LINES]) }}
                </li>
              </ul>
              <div class="ext-look__actions">
                <ExtButton
                  v-if="openWidget"
                  small
                  icon="external"
                  :label="t(`lookup.open.${row.kind}`)"
                  @click.stop="open(row)"
                />
                <BuyButton
                  v-if="buyKind(row.kind)"
                  :item="row.id"
                  :kind="buyKind(row.kind)"
                  :label="t('build_checker.gear.buy_unique')"
                />
              </div>
            </template>
          </div>
          <PriceTag :divines="priceOf(row)" class="ext-look__price" />
        </li>
      </ul>
    </template>
  </ExtWidgetLayout>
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
import { AppConfig } from "@/web/Config";
import { usePoeninja } from "@/web/background/Prices";
import type { BuyKind } from "../../core/trade/buy-query";
import {
  LOOKUP_KINDS,
  searchLookup,
  type LookupKind,
} from "../../core/lookup/lookup";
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
  ExtBanner,
  ExtButton,
  ExtHotkeyLink,
  ExtIcon,
  ExtInput,
  ExtEmptyState,
  ExtSlot,
  ExtTabs,
  ExtWidgetLayout,
} from "../components";

const EXAMPLES = ["mod", "gem", "area", "effect"] as const;
const MAX_RECENT = 8;
const MAX_FROM_BUILD = 12;
const MAX_LINES = 8;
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
    ExtWidgetLayout,
    ExtIcon,
    BuyButton,
    ExtBanner,
    ExtButton,
    ExtEmptyState,
    ExtHotkeyLink,
    ExtInput,
    ExtSlot,
    ExtTabs,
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
    const lines = computed(() => results.value[active.value]?.lines() ?? []);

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
      MAX_LINES,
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
  padding: var(--ext-space-3);
  background: var(--ext-panel-surface);
}
.ext-look__muted {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-look__input {
  width: 100%;
  font-size: 1.125rem;
}
.ext-look__start {
  display: grid;
  gap: var(--ext-space-4);
}
.ext-look__start h3 {
  margin: 0 0 var(--ext-space-2);
  color: var(--ext-gold);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-look__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
.ext-look__guide:hover {
  border-color: var(--ext-gold);
  color: var(--ext-gold);
}
.ext-look__chip img {
  width: 1.75rem;
  height: 1.75rem;
  object-fit: contain;
}
.ext-look__chip i {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-look__guides {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
.ext-look__guide {
  position: relative;
  isolation: isolate;
  display: flex;
  flex: 1 1 13rem;
  min-height: 4.5rem;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  text-align: start;
}
/* Na aba, os guias crescem até o fim dela e mostram a pintura de cada um. */
.ext-docked .ext-look :deep(.ext-widget-layout__body),
.ext-docked .ext-look :deep(.ext-widget-layout__main) {
  align-content: stretch;
}
.ext-docked .ext-look__start {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.ext-docked .ext-look__all {
  display: flex;
  flex: 1;
  flex-direction: column;
}
/* São sete guias: quatro em cima e três embaixo, sem buraco no fim. */
.ext-docked .ext-look__guides {
  display: grid;
  grid-template-rows: repeat(2, minmax(4.5rem, 1fr));
  grid-template-columns: repeat(12, minmax(0, 1fr));
}
.ext-docked .ext-look__guide {
  grid-column: span 4;
  overflow: hidden;
}
.ext-docked .ext-look__guide:nth-child(-n + 4) {
  grid-column: span 3;
}
.ext-docked .ext-look__guide::before {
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
  line-height: 1.35;
  font: normal 1.125rem var(--ext-font-display);
}
.ext-look__guide small {
  color: var(--ext-muted);
  font-family: var(--ext-font-body);
}
.ext-look__list {
  margin: var(--ext-space-2) 0 0;
  padding: 0;
  list-style: none;
}
.ext-look__row {
  display: flex;
  align-items: flex-start;
  gap: var(--ext-space-3);
  padding: var(--ext-space-2);
  cursor: pointer;
}
.ext-look__row:hover {
  background: var(--ext-well);
}
.ext-look__row[aria-selected="true"] {
  background: var(--ext-panel-raised);
  box-shadow: inset 0 0 0 1px var(--ext-gold);
}
.ext-look__text {
  display: grid;
  flex: 1;
  gap: 2px;
  min-width: 0;
}
.ext-look__row[aria-selected="true"] .ext-look__label {
  color: var(--ext-gold);
}
.ext-look__lines {
  margin: var(--ext-space-1) 0;
  padding: 0;
  font-size: 0.9375rem;
  line-height: 1.5;
  list-style: none;
}
.ext-look__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
  margin-top: var(--ext-space-1);
}
.ext-look__price {
  color: var(--ext-gold);
}
</style>
