<template>
  <div v-if="!error" class="layout-column min-h-0" style="height: auto">
    <div class="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1">
      <div class="flex items-baseline text-gray-500">
        <span class="mr-1">{{ t(":matched") }}</span>
        <span v-if="!list" class="text-gray-600">...</span>
        <span v-else>{{ list.total }}{{ list.inexact ? "+" : "" }}</span>
      </div>
      <online-filter v-if="list" :filters="filters" api="trade" />
      <div class="flex-1"></div>
      <trade-links v-if="list" :get-link="makeTradeLink" />
    </div>

    <!-- [ext] login do trade para viajar ao refúgio, ou o motivo de a viagem falhar -->
    <hideout-notice :needs-login="needsTradeLogin" />
    <div class="layout-column overflow-y-auto overflow-x-hidden">
      <table class="table-stripped w-full">
        <thead>
          <tr class="text-left">
            <th v-if="item.stackSize" class="trade-table-heading">
              <div class="px-2">
                <ExtSortHeader
                  :sort="sort"
                  k="stock"
                  :label="t(':stock')"
                  @sort="sortBy"
                />
              </div>
            </th>
            <th v-if="filters.itemLevel" class="trade-table-heading">
              <div class="px-2">
                <ExtSortHeader
                  :sort="sort"
                  k="itemLevel"
                  :label="t(':item_level')"
                  @sort="sortBy"
                />
              </div>
            </th>
            <th
              v-if="isGem || item.category === ItemCategory.UncutGem"
              class="trade-table-heading"
            >
              <div class="px-2">
                <ExtSortHeader
                  :sort="sort"
                  k="level"
                  :label="t(':gem_level')"
                  @sort="sortBy"
                />
              </div>
            </th>
            <th v-if="isGem || grantsSkill" class="trade-table-heading">
              <div class="px-2">
                <ExtSortHeader
                  :sort="sort"
                  k="sockets"
                  :label="t(':gem_sockets')"
                  @sort="sortBy"
                />
              </div>
            </th>
            <th
              v-if="(filters.quality && !filters.quality.disabled) || isGem"
              class="trade-table-heading"
            >
              <div class="px-2">
                <ExtSortHeader
                  :sort="sort"
                  k="quality"
                  :label="t(':quality')"
                  @sort="sortBy"
                />
              </div>
            </th>
            <th class="trade-table-heading" :class="{ 'w-full': !showSeller }">
              <div class="pl-4 pr-2">
                <ExtSortHeader
                  class="ml-1 pl-1.5"
                  :sort="sort"
                  k="listed"
                  :label="t(':listed')"
                  @sort="sortBy"
                />
              </div>
            </th>
            <th v-if="showSeller" class="trade-table-heading w-full">
              <div class="px-2">
                <ExtSortHeader
                  :sort="sort"
                  k="seller"
                  :label="t(':seller')"
                  @sort="sortBy"
                />
              </div>
            </th>
            <!-- [ext] preço sempre na última coluna, como nas janelas do addon -->
            <th class="trade-table-heading">
              <div class="px-2 text-right">
                <ExtSortHeader
                  :sort="sort"
                  k="price"
                  :label="t(':price')"
                  @sort="sortBy"
                />
              </div>
            </th>
            <!-- [ext] -->
            <th v-if="travelEnabled" class="trade-table-heading">
              <div>&nbsp;</div>
            </th>
          </tr>
        </thead>
        <tbody>
          <template v-for="(result, idx) in groupedResults">
            <tr v-if="!result" :key="idx" aria-hidden="true">
              <td colspan="100" class="text-transparent">***</td>
            </tr>
            <trade-item
              v-else
              :key="result.id"
              :result="result"
              :item="item"
              :show-seller="showSeller"
              :item-level="filters.itemLevel"
              :quality="filters.quality"
            />
          </template>
        </tbody>
      </table>
      <!-- LIKELY PRICE FIXED -->
      <div
        v-if="isLikelyPriceFixed"
        class="mt-2 rounded border-2 border-gray-600 p-2"
      >
        <div class="flex leading-none text-gray-400">
          <div class="mt-1">
            {{ t(":likely_price_fixed") }}
          </div>
          <div class="flex-1" />
          <div class="pl-2">
            <button class="btn" @click="execFilterExaltDivine">
              {{ t(":filter_exalt_divine") }}
              <i class="fas fa-history text-xs" />
            </button>
          </div>
        </div>
      </div>

      <!-- Extraction Value -->
      <extraction-value :item="item" :first-result="cheapest" />

      <!-- ADDED AUGMENTS COST -->
      <!-- <div
        v-if="addedAugments && addedAugments.length"
        class="p-2 border-2 border-gray-600 rounded mt-2 flex items-center"
      >
        <div class="w-fit">{{ t(":added_augments") }}</div>
        <div class="flex px-2 items-center">
          <item-sum-price
            :items="
              addedAugments.map((augment) =>
                augment ? augment.baseItem : null,
              )
            "
          />
        </div>
      </div> -->
    </div>
  </div>
  <ui-error-box v-else>
    <template #name>{{ t(":error") }}</template>
    <p>Error: {{ error }}</p>
    <div v-if="error && errorFix" class="rounded border p-1">
      {{ errorFix }}
    </div>
    <template #actions>
      <button class="btn" @click="execSearch">{{ t("Retry") }}</button>
      <button class="btn" @click="openTradeLink">{{ t("Browser") }}</button>
    </template>
  </ui-error-box>
</template>

<script lang="ts">
import {
  defineComponent,
  computed,
  watch,
  PropType,
  inject,
  ref,
  onMounted,
  onUnmounted,
} from "vue";
import { useI18nNs } from "@/web/i18n";
import UiPopover from "@/web/ui/Popover.vue";
import UiErrorBox from "@/web/ui/UiErrorBox.vue";
import { createTradeRequest } from "./pathofexile-trade";
import { getTradeEndpoint } from "./common";
import { AppConfig } from "@/web/Config";
import { PriceCheckWidget } from "@/web/overlay/interfaces";
import { ItemFilters, StatFilter } from "../filters/interfaces";
import { ItemCategory, ParsedItem } from "@/parser";
import { artificialSlowdown } from "./artificial-slowdown";
import ItemQuickPrice from "@/web/ui/ItemQuickPrice.vue";
import OnlineFilter from "./OnlineFilter.vue";
import TradeLinks from "./TradeLinks.vue";
import TradeItem from "./TradeItem.vue";
import { useTradeApi } from "./trade-api";
import { GEM, GRANTS_REAL_SKILL } from "@/parser/meta";
import ItemSumPrice from "@/web/ui/ItemSumPrice.vue";
import ExtractionValue from "./ExtractionValue.vue";
import HideoutNotice from "@/ext/ui/pricing/HideoutNotice.vue"; // [ext]
import { loginRevision, travelEnabled } from "@/ext/ui/pricing/hideout-travel"; // [ext]
import { ExtSortHeader } from "@/ext/ui/components"; // [ext]
import { useSort } from "@/ext/ui/composables/sort"; // [ext]
import { listingDivines } from "@/ext/adapters/ee2-data/listing-value"; // [ext]
import { rememberSeenPrice } from "@/ext/ui/pricing/seen-price"; // [ext]

const slowdown = artificialSlowdown(900);

const LOADING_ROWS = 6;

export default defineComponent({
  components: {
    ExtSortHeader, // [ext]
    HideoutNotice, // [ext]
    ExtractionValue,
    ItemQuickPrice,
    ItemSumPrice,
    OnlineFilter,
    TradeLinks,
    TradeItem,
    UiErrorBox,
    UiPopover,
  },
  props: {
    filters: {
      type: Object as PropType<ItemFilters>,
      required: true,
    },
    stats: {
      type: Array as PropType<StatFilter[]>,
      required: true,
    },
    item: {
      type: Object as PropType<ParsedItem>,
      required: true,
    },
  },
  setup(props) {
    const widget = computed(() => AppConfig<PriceCheckWidget>("price-check")!);
    watch(
      () => props.item,
      (item) => {
        slowdown.reset(item);
      },
      { immediate: true },
    );

    const { error, searchResult, groupedResults, search } = useTradeApi();

    const showBrowser = inject<(url: string) => void>("builtin-browser")!;

    const { t } = useI18nNs("trade_result");

    // [ext] Ordenar pelo título da coluna; sem escolha, fica a ordem do trade.
    const { sort, sorted, sortBy } = useSort(
      groupedResults,
      {
        price: { value: (r) => listingDivines(r.priceAmount, r.priceCurrency) },
        stock: { value: (r) => r.stackSize, first: "desc" },
        itemLevel: {
          value: (r) => Number.parseInt(r.itemLevel ?? "", 10),
          first: "desc",
        },
        level: {
          value: (r) => Number.parseInt(r.level ?? "", 10),
          first: "desc",
        },
        sockets: { value: (r) => r.gemSockets, first: "desc" },
        quality: {
          value: (r) => Number.parseInt(r.quality ?? "", 10),
          first: "desc",
        },
        listed: { value: (r) => r.indexedAt, first: "desc" },
        seller: {
          value: (r) =>
            widget.value.showSeller === "ign" ? r.ign : r.accountName,
        },
      },
      { key: "", direction: "asc" },
    );

    function makeTradeLink() {
      return searchResult.value
        ? `https://${getTradeEndpoint()}/trade2/search/poe2/${props.filters.trade.league}/${searchResult.value.id}`
        : `https://${getTradeEndpoint()}/trade2/search/poe2/${props.filters.trade.league}?q=${JSON.stringify(createTradeRequest(props.filters, props.stats, props.item))}`;
    }

    // Shift Key Detection
    const isShiftPressed = ref(false);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Shift") {
        isShiftPressed.value = true;
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === "Shift") {
        isShiftPressed.value = false;
      }
    };

    onMounted(() => {
      window.addEventListener("keydown", handleKeyDown);
      window.addEventListener("keyup", handleKeyUp);
    });

    onUnmounted(() => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    });

    // [ext] o Ctrl+E desta peça passa a mostrar o preço achado aqui
    let searched = props.item;
    function searchItem() {
      searched = props.item;
      return search(props.filters, props.stats, props.item);
    }
    watch(groupedResults, (results) => rememberSeenPrice(searched, results));

    // [ext] entrou no trade: busca de novo, agora com o código da viagem
    watch(loginRevision, () => {
      if (searchResult.value) searchItem();
    });

    return {
      t,
      travelEnabled, // [ext]
      needsTradeLogin: computed(
        () =>
          groupedResults.value.some((res) => res.isInstantBuyout) &&
          !groupedResults.value.some((res) => res.hideoutToken),
      ), // [ext]
      sort, // [ext]
      // [ext] o primeiro na ordem do trade, seja qual for a ordem mostrada
      cheapest: computed(() =>
        slowdown.isReady.value ? groupedResults.value.at(0) : undefined,
      ),
      sortBy, // [ext]
      list: searchResult,
      groupedResults: computed(() =>
        slowdown.isReady.value
          ? sorted.value // [ext]
          : Array<undefined>(LOADING_ROWS),
      ),
      execSearch: () => {
        searchItem(); // [ext]
      },
      execFilterExaltDivine: () => {
        props.filters.trade.currency = "exalted_divine";
      },
      error,
      errorFix: computed(() => {
        console.log(error.value);
        if (error.value?.startsWith("Query is too complex.")) {
          return t(":fix_complex_query");
        }

        return undefined;
      }),
      showSeller: computed(() => widget.value.showSeller),
      makeTradeLink,
      openTradeLink() {
        showBrowser(makeTradeLink());
      },
      // Shift key state and methods
      isShiftPressed,
      ItemCategory,
      isGem: computed(
        () => props.item.category && GEM.has(props.item.category),
      ),
      grantsSkill: computed(
        () => props.item.category && GRANTS_REAL_SKILL.has(props.item.category),
      ),
      isLikelyPriceFixed: computed(() => {
        // if it isn't filling listings it probably is fine
        if (groupedResults.value.length <= 15) {
          return false;
        }
        const commonCurrencyPrices = groupedResults.value.filter((res) => {
          return (
            // is a common currency
            /chaos|exalted|divine/i.test(res.priceCurrency) ||
            // is a common very low value currency (but not enhanced versions)
            // NOTE: BECAUSE WE CANT HAVE NICE THINGS HERE
            ((res.priceCurrency === "aug" ||
              res.priceCurrency === "regal" ||
              res.priceCurrency === "transmute") &&
              res.priceAmount < 30)
          );
        });
        if (commonCurrencyPrices.length < 5) {
          return true;
        }

        return false;
      }),
      addedAugments: computed(() => {
        return props.item.augmentSockets?.augments.filter(
          (i) => i && !i.existing,
        );
      }),
    };
  },
});
</script>

<style lang="postcss">
.trade-table-heading {
  @apply sticky top-0;
  @apply bg-gray-800;
  @apply m-0 p-0;
  @apply whitespace-nowrap;

  & > div {
    @apply border-b border-gray-700;
  }
}

.account-status {
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 100%;

  &.instantBuyout {
    /* */
  }

  &.online {
    @apply bg-pink-400;
  }

  &.offline {
    @apply bg-red-600;
  }

  &.afk {
    @apply bg-orange-500;
  }

  &.rank-2 {
    @apply bg-blue-600;
  }

  &.rank-3 {
    @apply bg-yellow-600;
  }
}
</style>
