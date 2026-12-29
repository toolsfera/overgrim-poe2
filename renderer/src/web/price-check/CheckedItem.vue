<template>
  <div
    v-if="noUniqueSelection"
    ref="root"
    class="layout-column ext-theme ext-price min-h-0"
    :data-compact="compact"
    :data-beside="joint?.sideBySide.value || undefined"
  >
    <!-- [ext] Cabeçalho da avaliação com a mesma arte da qualidade do item. -->
    <header
      v-if="item.rarity && !joint?.active.value"
      class="ext-banner ext-banner--compact ext-price__head"
    >
      <ItemTitle :item="item" class="ext-price__title" />
    </header>
    <div class="ext-price__overview">
      <price-trend
        v-if="extShowNinjaPrice"
        :item="item"
        :filters="itemFilters"
      />
      <ChargedItemReview
        v-if="isChargedItem(item) && !item.isUnidentified"
        :item="item"
      />
      <RareEstimate :item="item" :compact="compact" :brief="searched" />
      <UniqueRank :item="item" />
      <template v-if="!compact">
        <GemGuide :item="item" />
        <!-- [ext] aberta junto da build, a busca de peça barata começa recolhida -->
        <ExtButton
          v-if="searchHidden"
          variant="cta"
          icon="search"
          class="ext-price__anyway"
          :label="t('ext.item_decision.search_anyway')"
          @click="searchAnyway = true"
        />
        <ItemBuildAi :item="item" />
      </template>
      <CompactPrice
        v-else-if="tradeAPI === 'trade'"
        :item="item"
        :searching="doSearch"
        @search="doSearch = true"
      />
    </div>
    <div v-show="!searchHidden && !compact" class="ext-price__filters">
      <div class="ext-price__filters-head">
        <h4 class="ext-price__filters-title">{{ msg.search.title }}</h4>
        <ExtBadge
          :tone="hasActiveSearchFilters ? 'gold' : 'muted'"
          :label="activeSearchSummary"
        />
      </div>
      <filter-name :filters="itemFilters" :item="item" />
      <filters-block
        ref="filtersComponent"
        :filters="itemFilters"
        :stats="itemStats"
        :item="item"
        :presets="presets"
        @preset="selectPreset"
        @submit="doSearch = true"
      />
    </div>
    <trade-listing
      v-if="tradeAPI === 'trade' && doSearch"
      class="ext-price__results"
      ref="tradeService"
      :filters="itemFilters"
      :stats="itemStats"
      :item="item"
    />
    <trade-bulk
      v-if="tradeAPI === 'bulk' && doSearch"
      class="ext-price__results"
      ref="tradeService"
      :filters="itemFilters"
      :item="item"
    />
    <div
      v-if="!doSearch && !searchHidden && !(compact && tradeAPI === 'trade')"
      class="ext-price__actions flex items-center justify-between"
    >
      <div class="flex w-40" @mouseenter="handleSearchMouseenter">
        <ExtButton
          variant="cta"
          icon="search"
          :label="t('Search')"
          @click="doSearch = true"
        />
      </div>
      <div class="flex flex-row gap-1">
        <trade-links v-if="tradeAPI === 'trade'" :get-link="makeTradeLink" />
      </div>
    </div>
    <stack-value :filters="itemFilters" :item="item" />
    <div
      v-if="showSupportLinks && !compact"
      class="mt-auto border border-dashed p-2"
    >
      <!-- <div class="mb-1">
        {{ t("Support development on") }}
        <a
          href="https://patreon.com/awakened_poe_trade"
          class="inline-flex align-middle animate__animated animate__fadeInRight"
          target="_blank"
          ><img class="inline h-5" src="/images/Patreon.svg"
        /></a>
      </div> -->
      <i18n-t keypath="app.thanks_3rd_party" tag="div">
        <a
          href="https://poe.ninja/support"
          target="_blank"
          class="rounded bg-gray-900 px-1"
          >poe.ninja</a
        >
      </i18n-t>
    </div>
    <tip
      v-else-if="showTip && !compact"
      :selected="showTip"
      class="ext-price__tip"
    />

    <item-check-links
      v-if="showItemCheck && !compact"
      class="mt-auto"
      :item="item"
      :native="false"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, watch, ref, nextTick, computed } from "vue";
import { useI18n } from "vue-i18n";
import { ItemRarity, ItemCategory, ParsedItem } from "@/parser";
import TradeListing from "./trade/TradeListing.vue";
import TradeBulk from "./trade/TradeBulk.vue";
import TradeLinks from "./trade/TradeLinks.vue";
import { apiToSatisfySearch, getTradeEndpoint } from "./trade/common";
import PriceTrend from "./trends/PriceTrend.vue";
import FiltersBlock from "./filters/FiltersBlock.vue";
import { createPresets } from "./filters/create-presets";
import PricePrediction from "./price-prediction/PricePrediction.vue";
import StackValue from "./stack-value/StackValue.vue";
import FilterName from "./filters/FilterName.vue";
import Tip from "../help/Tip.vue";
// [ext] estimativa local de raros do addon
import { ExtBadge, ExtButton } from "@/ext/ui/components";
import RareEstimate from "@/ext/ui/pricing/RareEstimate.vue";
import ItemBuildAi from "@/ext/ui/pricing/ItemBuildAi.vue";
import ItemTitle from "@/ext/ui/pricing/ItemTitle.vue";
import UniqueRank from "@/ext/ui/pricing/UniqueRank.vue";
import GemGuide from "@/ext/ui/pricing/GemGuide.vue";
import CompactPrice from "@/ext/ui/pricing/CompactPrice.vue";
import ChargedItemReview from "@/ext/ui/pricing/ChargedItemReview.vue";
import { usePricingMessages } from "@/ext/ui/pricing/pricing-messages";
import { useJointView } from "@/ext/ui/pricing/joint-view";
import { rootFontPx } from "@/ext/ui/layout/screen-scale";
import { isDisposal } from "@/ext/core/pricing/item-decision";
import { isChargedItem } from "@/ext/adapters/ee2-item/charged-item";
import { getAddonSettings } from "@/ext/adapters/ee2-config/addon-settings";
import {
  CATEGORY_TO_TRADE_ID,
  createTradeRequest,
} from "./trade/pathofexile-trade";
import { AppConfig, TipsFrequency } from "@/web/Config";
import { FilterPreset } from "./filters/interfaces";
import { PriceCheckWidget } from "../overlay/interfaces";
import { useLeagues } from "@/web/background/Leagues";
import { randomTip, TIP_FREQUENCY_MAP } from "../help/tips";
import ItemCheckLinks from "../item-check/ItemCheckLinks.vue";

/** [ext] Altura, em rem, para uns 15 anúncios com o cabeçalho deles. */
const LISTINGS_REM = 28;

let _showSupportLinksCounter = 0;
let _showTipCounter = 15;

export default defineComponent({
  name: "CheckedItem",
  emits: ["item-editor-selection"],
  components: {
    PricePrediction,
    TradeListing,
    TradeBulk,
    TradeLinks,
    PriceTrend,
    FiltersBlock,
    FilterName,
    StackValue,
    Tip,
    ItemCheckLinks,
    ExtBadge, // [ext]
    ExtButton, // [ext]
    RareEstimate, // [ext]
    ItemBuildAi, // [ext]
    ItemTitle, // [ext]
    UniqueRank, // [ext]
    GemGuide, // [ext]
    CompactPrice, // [ext]
    ChargedItemReview,
  },
  props: {
    item: {
      type: Object as PropType<ParsedItem>,
      required: true,
    },
    advancedCheck: {
      type: Boolean,
      required: true,
    },
    /** [ext] sem filtros nem atalhos: só o valor e os anúncios */
    compact: { type: Boolean, default: false },
  },
  setup(props, ctx) {
    const widget = computed(() => AppConfig<PriceCheckWidget>("price-check")!);
    const leagues = useLeagues();

    const presets = ref<{ active: string; presets: FilterPreset[] }>(null!);
    const itemFilters = computed(
      () =>
        presets.value.presets.find(
          (preset) => preset.id === presets.value.active,
        )!.filters,
    );
    const itemStats = computed(
      () =>
        presets.value.presets.find(
          (preset) => preset.id === presets.value.active,
        )!.stats,
    );
    const doSearch = ref(false);
    // [ext]
    const joint = useJointView();
    const searchAnyway = ref(false);
    watch(
      () => props.item,
      () => (searchAnyway.value = false),
    );
    const searchHidden = computed(
      () =>
        !!joint?.active.value &&
        !searchAnyway.value &&
        !doSearch.value &&
        isDisposal(joint.destination.value?.kind),
    );
    const tradeAPI = ref<"trade" | "bulk">("bulk");
    // [ext] Buscou: a estimativa vira uma linha e, se faltar altura, os mods recolhem.
    const root = ref<HTMLElement | null>(null);
    const searched = ref(false);
    watch(
      () => props.item,
      () => (searched.value = false),
    );
    watch(
      () => [props.item, doSearch.value],
      async () => {
        if (!doSearch.value || props.compact) return;
        searched.value = true;
        await nextTick();
        const top = root.value
          ?.querySelector(".ext-price__results")
          ?.getBoundingClientRect().top;
        const room = LISTINGS_REM * rootFontPx(AppConfig().fontSize);
        if (top !== undefined && window.innerHeight - top < room)
          filtersComponent.value?.foldStats();
      },
      { immediate: true },
    );

    // TradeListing.vue OR TradeBulk.vue
    const tradeService = ref<{ execSearch(): void } | null>(null);
    // FiltersBlock.vue
    const filtersComponent = ref<InstanceType<typeof FiltersBlock>>(null!);

    watch(
      () => props.item,
      (item, prevItem) => {
        performance.mark("checked-item-item-changed");
        const prevCurrency =
          presets.value != null ? itemFilters.value.trade.currency : null;

        presets.value = createPresets(item, {
          league: leagues.selectedId.value!,
          collapseListings: widget.value.collapseListings,
          activateStockFilter: widget.value.activateStockFilter,
          searchStatRange: widget.value.searchStatRange,
          useEn:
            (AppConfig().language === "cmn-Hant" &&
              AppConfig().realm === "pc-ggg") ||
            AppConfig().preferredTradeSite === "www",
          currency:
            prevItem &&
            item.info.namespace === prevItem.info.namespace &&
            item.info.refName === prevItem.info.refName
              ? prevCurrency
              : widget.value.defaultCurrency,
          listingType: widget.value.listingType,
          defaultAllSelected: widget.value.defaultAllSelected,
        });

        if (
          (!props.advancedCheck && !widget.value.smartInitialSearch) ||
          (props.advancedCheck && !widget.value.lockedInitialSearch)
        ) {
          doSearch.value = false;
        } else {
          doSearch.value = Boolean(
            item.rarity === ItemRarity.Unique ||
            item.category === ItemCategory.HeistBlueprint ||
            item.category === ItemCategory.SanctumRelic ||
            item.category === ItemCategory.Charm ||
            !CATEGORY_TO_TRADE_ID.has(item.category!) ||
            item.isUnidentified ||
            item.isVeiled,
          );
        }

        tradeAPI.value = apiToSatisfySearch(
          props.item,
          itemStats.value,
          itemFilters.value,
        );

        if (tradeAPI.value === "bulk") {
          itemFilters.value.trade.listingType = "online";
        }
        performance.mark("checked-item-switch-item-end");
      },
      { immediate: true, deep: true },
    );

    watch(
      () => [props.item, doSearch.value],
      () => {
        if (doSearch.value === false) return;

        tradeAPI.value = apiToSatisfySearch(
          props.item,
          itemStats.value,
          itemFilters.value,
        );

        // NOTE: child `trade-xxx` component renders/receives props on nextTick
        nextTick(() => {
          if (tradeService.value) {
            tradeService.value.execSearch();
          }
        });
      },
      { deep: false, immediate: true },
    );

    watch(
      () => [props.item, doSearch.value, itemStats.value, itemFilters.value],
      (curr, prev) => {
        const cItem = curr[0];
        const pItem = prev[0];
        const cIntaracted = curr[1];
        const pIntaracted = prev[1];

        if (cItem === pItem && cIntaracted === true && pIntaracted === true) {
          // force user to press Search button on change
          doSearch.value = false;
        }
      },
      { deep: true },
    );

    watch(
      () => [props.item, JSON.stringify(itemFilters.value.trade)],
      (curr, prev) => {
        const cItem = curr[0];
        const pItem = prev[0];
        const cTrade = curr[1];
        const pTrade = prev[1];

        if (cItem === pItem && cTrade !== pTrade) {
          nextTick(() => {
            doSearch.value = true;
          });
        }
      },
      { deep: false },
    );

    const noUniqueSelection = computed(() => {
      return !(
        props.item.rarity === ItemRarity.Unique &&
        props.item.isUnidentified &&
        props.item.info.unique == null
      );
    });

    function handleSearchMouseenter(e: MouseEvent) {
      if (
        (filtersComponent.value.$el as HTMLElement).contains(
          e.relatedTarget as HTMLElement,
        )
      ) {
        doSearch.value = true;

        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      }
    }

    const showSupportLinks = ref(false);
    const showTip = ref(0);
    watch(
      () => [props.item, doSearch.value],
      ([cItem, cInteracted], [pItem]) => {
        if (
          _showSupportLinksCounter >= 13 &&
          (!cInteracted || tradeAPI.value === "bulk")
        ) {
          showSupportLinks.value = true;
          _showSupportLinksCounter = 0;
        } else {
          showSupportLinks.value = false;
          if (
            AppConfig().tipsFrequency !== TipsFrequency.Never &&
            (AppConfig().tipsFrequency === TipsFrequency.Always ||
              _showTipCounter >=
                TIP_FREQUENCY_MAP[AppConfig().tipsFrequency]) &&
            !cInteracted
          ) {
            _showTipCounter = 0;
            showTip.value = randomTip();
          } else {
            showTip.value = 0;
            if (cItem !== pItem) {
              _showTipCounter += 1;
            }
          }

          if (cItem !== pItem) {
            _showSupportLinksCounter += 1;
          }
        }
      },
    );

    watch(
      () => itemFilters.value.itemEditorSelection,
      (val) => {
        ctx.emit("item-editor-selection", val);
      },
      { deep: true },
    );

    const { t } = useI18n();
    const msg = usePricingMessages(); // [ext]
    const activeModsCount = computed(
      () => itemStats.value.filter((stat) => !stat.disabled).length,
    );
    const activeExtrasCount = computed(() => {
      const f = itemFilters.value;
      const optional = [
        f.socketNumber,
        f.linkedSockets,
        f.mapTier,
        f.awardedAscendancyPoints,
        f.areaLevel,
        f.heistWingsRevealed,
        f.sentinelCharge,
        f.itemLevel,
        f.requires?.level,
        f.stackSize,
        f.whiteSockets,
        f.augmentSockets,
        f.gemLevel,
        f.quality,
        f.unidentifiedTier,
        f.unidentified,
        f.veiled,
        f.foil,
        f.ultimatumHint,
      ];
      let count = optional.filter((opt) => opt && !opt.disabled).length;
      if (f.influences) {
        count += f.influences.filter((inf) => !inf.disabled).length;
      }
      if (
        (f.rarity?.value === "magic" || f.rarity?.value === "normal") &&
        !f.rarity.disabled
      ) {
        count += 1;
      }
      return count;
    });
    const hasActiveSearchFilters = computed(
      () => activeModsCount.value > 0 || activeExtrasCount.value > 0,
    );
    const activeSearchSummary = computed(() => {
      const mods = activeModsCount.value;
      const extras = activeExtrasCount.value;
      const s = msg.value.search;
      if (!mods && !extras) return s.scope_only;
      const parts: string[] = [];
      if (mods) {
        parts.push(
          mods === 1 ? s.mods_one : s.mods_many.replace("{n}", String(mods)),
        );
      }
      if (extras) {
        parts.push(
          extras === 1
            ? s.extras_one
            : s.extras_many.replace("{n}", String(extras)),
        );
      }
      return parts.join(" · ");
    });

    return {
      // [ext]
      msg,
      root,
      searched,
      hasActiveSearchFilters,
      activeSearchSummary,
      joint,
      searchAnyway,
      searchHidden,
      isChargedItem,
      extShowNinjaPrice: computed(
        () => getAddonSettings(AppConfig()).priceCheck.showNinjaPrice,
      ),
      t,
      itemFilters,
      itemStats,
      doSearch,
      tradeAPI,
      tradeService,
      filtersComponent,
      showTip,
      noUniqueSelection,
      handleSearchMouseenter,
      showSupportLinks,
      presets: computed(() =>
        presets.value.presets.map((preset) => ({
          id: preset.id,
          active: preset.id === presets.value.active,
        })),
      ),
      selectPreset(id: string) {
        presets.value.active = id;
      },
      makeTradeLink() {
        return `https://${getTradeEndpoint()}/trade2/search/poe2/${itemFilters.value.trade.league}?q=${JSON.stringify(createTradeRequest(itemFilters.value, itemStats.value, props.item))}`;
      },
      showItemCheck: computed(() => widget.value.showItemCheck),
    };
  },
});
</script>

<style scoped>
.ext-price {
  background: var(--ext-panel-surface);
  gap: var(--ext-space-3);
  padding: var(--ext-space-4);
  overflow-y: auto;
  overflow-x: hidden;
}
.ext-price:not([data-compact="true"]) {
  padding-bottom: 2.5rem;
}
/* Ao lado da build, o recuo é o da coluna. */
.ext-price[data-beside="true"]:not([data-compact="true"]) {
  padding: 0 var(--ext-space-1) 0 0;
  background: none;
}
.ext-price .ext-price__head {
  --ext-banner: var(--ext-banner-item-quality);
  margin: calc(-1 * var(--ext-space-4)) calc(-1 * var(--ext-space-4)) 0;
  padding-inline: var(--ext-space-4);
}
.ext-price__title.ext-item-title {
  margin: 0;
  text-align: start;
}
.ext-price__head,
.ext-price__overview,
.ext-price__filters {
  flex-shrink: 0;
}
.ext-price__overview,
.ext-price__filters {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ext-space-3);
  min-width: 0;
}
.ext-price__filters {
  gap: var(--ext-space-2);
}
.ext-price__filters-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
}
.ext-price__filters-title {
  margin: 0;
  color: var(--ext-muted);
  font: var(--ext-text-sm) / 1.2 var(--ext-font-display);
  letter-spacing: 0.04em;
}
.ext-price__actions {
  margin-top: var(--ext-space-1);
}
.ext-price__tip {
  margin-top: auto;
  padding: var(--ext-space-2) var(--ext-space-3);
  border: 1px solid color-mix(in srgb, var(--ext-verdict-tip) 45%, transparent);
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, var(--ext-verdict-tip) 6%, var(--ext-well));
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
  line-height: 1.4;
}
.ext-price__tip :deep(b) {
  color: var(--ext-verdict-tip);
  font-family: var(--ext-font-display);
  font-weight: normal;
  letter-spacing: 0.04em;
}
.ext-price__tip :deep(p) {
  margin: 0.2rem 0 0;
}
/* As setas do campo numérico roubam a largura e cortam o número. */
.ext-price :deep(input[type="number"]) {
  appearance: textfield;
}
.ext-price :deep(input[type="number"]::-webkit-inner-spin-button) {
  appearance: none;
  margin: 0;
}
.ext-price__anyway {
  justify-self: start;
}
.ext-price__overview:empty {
  display: none;
}
.ext-price__overview > :deep(*) {
  margin-block: 0;
}
.ext-price__overview:not(:empty) + .ext-price__filters {
  margin-top: var(--ext-space-3);
}
.ext-price .ext-price__results {
  min-height: min(9rem, 25vh);
}
.ext-price[data-compact="true"] .ext-price__results {
  max-height: 14rem;
}
</style>
