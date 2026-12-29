<template>
  <div
    style="top: 0; left: 0; height: 100%; width: 100%; position: absolute"
    class="pointer-events-none flex h-full grow"
    :class="{
      'flex-row': clickPosition === 'stash',
      'flex-row-reverse': clickPosition === 'inventory',
    }"
  >
    <div
      v-if="!isBrowserShown"
      class="layout-column shrink-0"
      style="width: var(--game-panel)"
    ></div>
    <!-- [ext] moldura com os cantos envolvendo decisão, preço e comparação -->
    <ExtFrame
      corners-only
      class="ext-pc-frame pointer-events-auto shrink-0"
      :class="{
        'ext-pc-frame--compact': compact,
        'ext-pc-frame--fit': framedSell,
      }"
      :style="{
        maxWidth: isBrowserShown
          ? undefined
          : 'calc(100vw - var(--game-panel, 0px))',
      }"
    >
      <div class="ext-pc-shell" :class="{ 'ext-pc-shell--framed': framedSell }">
        <!-- [ext] item e decisão por cima das duas metades -->
        <item-decision
          v-if="showDecision && item?.isOk()"
          class="shrink-0"
          :style="{ height: DECISION_HEIGHT }"
          :item="item.value"
          @close="closePriceCheck"
        />
        <div class="ext-pc-body">
          <!-- [ext] mais larga que no EE2 (28.75rem): a coluna do vendedor cabe nos anúncios -->
          <div
            id="price-window"
            class="layout-column min-w-0 shrink-0 text-gray-200"
            :class="{ 'ext-pc-sell--framed': framedSell }"
            :style="{
              // [ext] as duas metades descontam a moldura, senão a da direita sai cortada
              width: halfRem
                ? halfWidth
                : `min(${windowRem}rem, calc(100vw - var(--game-panel, 0px) - 20px))`,
              // [ext] o compacto só ocupa a altura que precisa
              ...(compact
                ? { height: 'auto', alignSelf: 'flex-start', maxHeight: '100%' }
                : {}),
            }"
          >
            <div class="ext-pc-sell-inner">
              <!-- [ext] a mesma faixa das partes ao lado, na mesma altura -->
              <column-title v-if="framedSell" id="sell">
                <div class="ext-pc-sell__utility">
                  <ui-popover
                    v-if="stableOrbCost && xchgRateCurrency?.id"
                    trigger="click"
                    boundary="#price-window"
                  >
                    <template #target>
                      <button type="button" class="ext-pc-sell__meta">
                        <i class="fas fa-exchange-alt" /> {{ stableOrbCost }}
                      </button>
                    </template>
                    <template #content>
                      <item-quick-price
                        class="text-base"
                        :price="{
                          min: stableOrbCost,
                          max: stableOrbCost,
                          currency: xchgRateCurrency.id,
                        }"
                        item-img="/images/divine.png"
                      />
                      <div v-for="i in 9" :key="i">
                        <div class="pl-1">
                          {{ i / 10 }} div ⇒
                          {{ Math.round((stableOrbCost * i) / 10) }}
                          {{ xchgRateCurrency.abbrev }}
                        </div>
                      </div>
                    </template>
                  </ui-popover>
                  <i
                    v-else-if="xchgRateLoading()"
                    class="fas fa-dna fa-spin px-1 text-gray-500"
                  />
                  <button
                    type="button"
                    class="ext-pc-sell__meta truncate"
                    @click="openLeagueSelection"
                  >
                    {{ title }}
                  </button>
                </div>
              </column-title>
              <!-- [ext] no compacto, a faixa do item faz as vezes do título -->
              <AppTitleBar
                v-if="!compact && !framedSell"
                :hide-close="showDecision"
                @close="closePriceCheck"
                @click="openLeagueSelection"
                :title="title"
              >
                <div class="flex items-center">
                  <!-- [ext] sem a faixa do item, o botão do compacto fica aqui -->
                  <compact-toggle
                    v-if="canCompact && !showDecision"
                    style="height: 1.5rem"
                  />
                  <ui-popover
                    v-if="stableOrbCost && xchgRateCurrency?.id"
                    trigger="click"
                    boundary="#price-window"
                  >
                    <template #target>
                      <button>
                        <i class="fas fa-exchange-alt" /> {{ stableOrbCost }}
                      </button>
                    </template>
                    <template #content>
                      <item-quick-price
                        class="text-base"
                        :price="{
                          min: stableOrbCost,
                          max: stableOrbCost,
                          currency: xchgRateCurrency.id,
                        }"
                        item-img="/images/divine.png"
                      />
                      <div v-for="i in 9" :key="i">
                        <div class="pl-1">
                          {{ i / 10 }} div ⇒
                          {{ Math.round((stableOrbCost * i) / 10) }}
                          {{ xchgRateCurrency.abbrev }}
                        </div>
                      </div>
                    </template>
                  </ui-popover>
                  <i
                    v-else-if="xchgRateLoading()"
                    class="fas fa-dna fa-spin px-2"
                  />
                  <div v-else class="w-8" />
                </div>
              </AppTitleBar>
              <div
                class="layout-column min-h-0 grow"
                :class="framedSell ? 'ext-pc-sell__body' : 'bg-gray-800'"
              >
                <background-info />
                <check-position-circle
                  v-if="showCheckPos"
                  :position="checkPosition"
                  style="z-index: -1"
                />
                <template v-if="item?.isErr()">
                  <!-- [ext] item em outro idioma: um clique resolve -->
                  <wrong-language
                    v-if="item.error.gameLanguage"
                    :language="item.error.gameLanguage"
                  />
                  <ui-error-box v-else class="m-4">
                    <template #name>{{ t(item.error.name) }}</template>
                    <template #actions
                      ><reload-trade-data
                        :item-text="item.error.rawText"
                        :pos="checkPosition"
                    /></template>
                    <p>
                      {{
                        item.error.format
                          ? t(item.error.message, item.error.format)
                          : t(item.error.message)
                      }}
                    </p>
                  </ui-error-box>
                  <pre class="m-4 overflow-x-hidden rounded bg-gray-900 p-2">{{
                    item.error.rawText
                  }}</pre>
                </template>
                <template v-else-if="item?.isOk()">
                  <unidentified-resolver
                    :item="item.value"
                    @identify="handleIdentification($event)"
                  />
                  <!-- [ext] só a decisão, os mods que importam e o preço -->
                  <item-compact
                    v-if="compact"
                    :item="item.value"
                    @close="closePriceCheck"
                  />
                  <!-- [ext] sem espaço ao lado, o resto do item vira uma aba -->
                  <item-view-tabs v-if="tabbed" v-model="itemTab" />
                  <checked-item
                    v-if="isLeagueSelected"
                    v-show="!tabbed || itemTab === 'price'"
                    :item="item.value"
                    :advanced-check="advancedCheck"
                    :compact="compact"
                  />
                  <item-side
                    v-if="tabbed"
                    v-show="itemTab === 'side'"
                    class="min-h-0 flex-1"
                    :item="item.value"
                  />
                </template>
                <div
                  v-if="isBrowserShown"
                  class="truncate bg-gray-900 px-6 py-2"
                >
                  <i18n-t keypath="app.toggle_browser_hint" tag="div">
                    <span class="rounded bg-gray-400 px-1 text-gray-900">{{
                      overlayKey
                    }}</span>
                  </i18n-t>
                </div>
              </div>
            </div>
          </div>
          <!-- [ext] serve para a build e antes/depois, empilhados ao lado do preço -->
          <item-side
            v-if="halfRem && item?.isOk() && !isBrowserShown"
            class="min-w-0 shrink-0"
            :style="{ width: halfWidth }"
            :item="item.value"
          />
        </div>
        <!-- [ext] preso embaixo, na largura das duas colunas -->
        <craft-log-panel
          v-if="framedSell && showDecision"
          embedded
          class="ext-pc-craft"
        />
      </div>
    </ExtFrame>
    <webview
      v-if="isBrowserShown"
      ref="iframeEl"
      class="pointer-events-auto flex-1"
      width="100%"
      height="100%"
    />
    <div v-else class="layout-column min-w-0 flex-1">
      <div
        class="flex"
        :class="{
          'flex-row': clickPosition === 'stash',
          'flex-row-reverse': clickPosition === 'inventory',
        }"
      >
        <related-items
          v-if="item?.isOk()"
          class="pointer-events-auto"
          :item="item.value"
          :click-position="clickPosition"
        />
        <rate-limiter-state class="pointer-events-auto" />
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { APP_NAME } from "@ipc/ext/brand"; // [ext]
import {
  defineComponent,
  inject,
  PropType,
  shallowRef,
  watch,
  computed,
  nextTick,
  provide,
  ref,
} from "vue";
import { Result, ok, err } from "neverthrow";
import { useI18n } from "vue-i18n";
import UiErrorBox from "@/web/ui/UiErrorBox.vue";
import UiPopover from "@/web/ui/Popover.vue";
import CheckedItem from "./CheckedItem.vue";
import BackgroundInfo from "./BackgroundInfo.vue";
import { MainProcess, Host } from "@/web/background/IPC";
import { usePoeninja } from "../background/Prices";
import { useLeagues } from "@/web/background/Leagues";
import { AppConfig } from "@/web/Config";
import { rootFontPx } from "@/ext/ui/layout/screen-scale"; // [ext]
import { ItemCategory, ItemRarity, parseClipboard, ParsedItem } from "@/parser";
import RelatedItems from "./related-items/RelatedItems.vue";
import RateLimiterState from "./trade/RateLimiterState.vue";
import UnidentifiedResolver from "./unidentified-resolver/UnidentifiedResolver.vue";
import CheckPositionCircle from "./CheckPositionCircle.vue";
import AppTitleBar from "@/web/ui/AppTitlebar.vue";
import ItemQuickPrice from "@/web/ui/ItemQuickPrice.vue";
import {
  PriceCheckWidget,
  WidgetManager,
  WidgetSpec,
} from "../overlay/interfaces";
import { loadUltraLateItems } from "@/assets/data";
import ReloadTradeData from "./fallback/ReloadTradeData.vue";
import { PRICE_REM } from "@/ext/core/pricing/item-columns"; // [ext]
import { PRICE_ONLY_TARGET } from "@/ext/adapters/host/price-only-hotkey"; // [ext]
import { COMPACT_REM, isCompact } from "@/ext/ui/pricing/compact-mode"; // [ext]
import CraftLogPanel from "@/ext/ui/craft-log/CraftLogPanel.vue"; // [ext]
import CompactToggle from "@/ext/ui/pricing/CompactToggle.vue"; // [ext]
import ColumnTitle from "@/ext/ui/pricing/ColumnTitle.vue"; // [ext]
import ItemCompact from "@/ext/ui/pricing/ItemCompact.vue"; // [ext]
import ItemDecision from "@/ext/ui/pricing/ItemDecision.vue"; // [ext]
import { createJointView, JOINT_VIEW } from "@/ext/ui/pricing/joint-view"; // [ext]
import ItemSide from "@/ext/ui/pricing/ItemSide.vue"; // [ext]
import ItemViewTabs from "@/ext/ui/pricing/ItemViewTabs.vue"; // [ext]
import WrongLanguage from "@/ext/ui/language/WrongLanguage.vue"; // [ext]
import { isGameLanguage, type GameLanguage } from "@ipc/ext/game-language"; // [ext]
import { isWaystone, useItemViews } from "@/ext/ui/pricing/use-item-views"; // [ext]
import ExtFrame from "@/ext/ui/components/ExtFrame.vue"; // [ext]

/** [ext] Largura da janela, usada no template e na área que segue o mouse. */
const WINDOW_WIDTH_REM = PRICE_REM;
/** [ext] Faixa do item e da decisão, com as telas abertas juntas. */
const DECISION_HEIGHT = "5.25rem";

type ParseError = {
  name: string;
  message: string;
  rawText: ParsedItem["rawText"];
  format?: string[];
  gameLanguage?: GameLanguage; // [ext]
};

export default defineComponent({
  widget: {
    type: "price-check",
    instances: "single",
    initInstance: (): PriceCheckWidget => {
      return {
        wmId: 0,
        wmType: "price-check",
        wmTitle: "",
        wmWants: "hide",
        wmZorder: "exclusive",
        wmFlags: ["hide-on-blur", "menu::skip"],
        showRateLimitState: false,
        apiLatencySeconds: 2,
        collapseListings: "api",
        smartInitialSearch: true,
        lockedInitialSearch: true,
        activateStockFilter: false,
        builtinBrowser: false,
        // [ext] Ctrl+D abre e fica aberta, como os textos do addon dizem; a que some ao soltar o
        // Ctrl vem sem tecla. Só vale para instalação nova.
        hotkey: null,
        hotkeyHold: "Ctrl",
        hotkeyLocked: "Ctrl + D",
        showSeller: false,
        searchStatRange: 10,
        showCursor: true,
        requestPricePrediction: false,
        // New Settings EE2
        defaultAllSelected: false,
        itemHoverTooltip: "keybind",
        alwaysShowTier: false,
        coreCurrency: "exalted",
        currencyVolume: "both",
        initialDelay: 48,
        defaultCurrency: null,
        listingType: "securable",
        savedAugments: {},
        showItemCheck: false, // [ext] já estão na janela do item
      };
    },
  } satisfies WidgetSpec,
  components: {
    AppTitleBar,
    CheckedItem,
    ExtFrame, // [ext]
    UnidentifiedResolver,
    BackgroundInfo,
    RelatedItems,
    RateLimiterState,
    CheckPositionCircle,
    ItemQuickPrice,
    UiErrorBox,
    UiPopover,
    ReloadTradeData,
    ColumnTitle,
    ItemSide,
    ItemDecision,
    ItemCompact,
    CompactToggle,
    CraftLogPanel,
    ItemViewTabs,
    WrongLanguage, // [ext]
  },
  props: {
    config: {
      type: Object as PropType<PriceCheckWidget>,
      required: true,
    },
  },
  setup(props) {
    const leagueId = computed(() => AppConfig().leagueId);

    watch(
      () => leagueId.value,
      () => {
        // still need this for when leagueId changes
        loadUltraLateItems();
      },
      { immediate: true },
    );

    const wm = inject<WidgetManager>("wm")!;
    const {
      xchgRate,
      xchgRateCurrency,
      initialLoading: xchgRateLoading,
      queuePricesFetch,
    } = usePoeninja();

    nextTick(() => {
      props.config.wmWants = "hide";
      props.config.wmFlags = ["hide-on-blur", "menu::skip"];
    });

    const item = ref<null | Result<ParsedItem, ParseError>>(null);
    const advancedCheck = shallowRef(false);
    const checkPosition = shallowRef({ x: 1, y: 1 });
    // [ext]
    const openAll = shallowRef(true);
    const windowRem = computed(() =>
      isCompact() ? COMPACT_REM : WINDOW_WIDTH_REM,
    );
    // A pedra-guia fica completa: ali o que importa é o perigo do mapa.
    const canCompact = computed(
      () => !!item.value?.isOk() && !isWaystone(item.value.value as ParsedItem),
    );
    const compact = computed(() => isCompact() && canCompact.value);
    const itemViews = useItemViews(
      () => (item.value?.isOk() ? (item.value.value as ParsedItem) : null),
      () => advancedCheck.value && openAll.value && !compact.value,
    );

    MainProcess.onEvent("MAIN->CLIENT::item-text", (e) => {
      // [ext] a mesma janela, com ou sem a build ao lado
      if (e.target !== "price-check" && e.target !== PRICE_ONLY_TARGET) return;
      openAll.value = e.target === "price-check";
      performance.mark("price-check-event");

      if (Host.isElectron && !e.focusOverlay) {
        // everything in CSS pixels
        // [ext] a mesma largura do template, senão a janela fecha com o mouse em cima
        const width = Math.min(
          windowRem.value * rootFontPx(AppConfig().fontSize),
          window.innerWidth - wm.poePanelWidth.value,
        );
        const screenX =
          e.position.x - window.screenX > window.innerWidth / 2
            ? window.screenX +
              window.innerWidth -
              wm.poePanelWidth.value -
              width
            : window.screenX + wm.poePanelWidth.value;
        MainProcess.sendEvent({
          name: "OVERLAY->MAIN::track-area",
          payload: {
            holdKey: props.config.hotkeyHold,
            closeThreshold: 2.5 * rootFontPx(AppConfig().fontSize),
            from: e.position,
            area: {
              x: screenX,
              y: window.screenY,
              width,
              height: window.innerHeight,
            },
            dpr: window.devicePixelRatio,
          },
        });
      }
      closeBrowser();
      wm.show(props.config.wmId);
      checkPosition.value = e.position;
      advancedCheck.value = e.focusOverlay;
      performance.mark("price-check-start-handling-item");
      item.value = handleItemPaste({
        clipboard: e.clipboard,
        item: e.item as ParsedItem,
      });

      if (item.value.isOk()) {
        queuePricesFetch();
      }
      performance.mark("price-check-event-end");
    });

    function handleItemPaste(e: { clipboard: string; item: ParsedItem }) {
      const newItem = (e.item ? ok(e.item) : parseClipboard(e.clipboard))
        .andThen((item) =>
          (item.category === ItemCategory.HeistContract &&
            item.rarity !== ItemRarity.Unique) ||
          (item.category === ItemCategory.Sentinel &&
            item.rarity !== ItemRarity.Unique)
            ? err("item.unknown")
            : ok(item),
        )
        .mapErr((err) => {
          if (err.startsWith("item.wrong_language")) {
            const [errName, gameLang, eeLang, lang] = err.split("|");
            return {
              name: `${errName}`,
              message: `${errName}_help`,
              rawText: e.clipboard,
              format: [gameLang, eeLang],
              gameLanguage: isGameLanguage(lang) ? lang : undefined, // [ext]
            };
          }

          return {
            name: `${err}`,
            message: `${err}_help`,
            rawText: e.clipboard,
          };
        });
      performance.mark("price-check-parse-end");
      return newItem;
    }

    function handleIdentification(identified: ParsedItem) {
      item.value = ok(identified);
    }

    MainProcess.onEvent("MAIN->OVERLAY::hide-exclusive-widget", () => {
      wm.hide(props.config.wmId);
    });

    watch(
      () => props.config.wmWants,
      (state) => {
        if (state === "hide") {
          closeBrowser();
        }
      },
    );

    const leagues = useLeagues();
    const title = computed(
      () => leagues.selectedId.value || APP_NAME, // [ext]
    );
    const stableOrbCost = computed(() =>
      xchgRate.value ? Math.round(xchgRate.value) : null,
    );
    const isBrowserShown = computed(() =>
      props.config.wmFlags.includes("has-browser"),
    );
    // [ext]
    const halfWidth = computed(
      () =>
        `min(${itemViews.halfRem.value ?? 0}rem, calc((100vw - var(--game-panel, 0px) - 20px - 0.75rem) / 2))`,
    );
    const framedSell = computed(() =>
      Boolean(
        itemViews.halfRem.value &&
        !compact.value &&
        item.value?.isOk() &&
        !isBrowserShown.value,
      ),
    );
    const overlayKey = computed(() => AppConfig().overlayKey);
    const showCheckPos = computed(
      () => wm.active.value && props.config.showCursor,
    );
    const isLeagueSelected = computed(() => Boolean(leagues.selectedId.value));
    const clickPosition = computed(() => {
      if (isBrowserShown.value) {
        return "inventory";
      } else {
        return checkPosition.value.x > window.screenX + window.innerWidth / 2
          ? "inventory"
          : "stash";
        // or {chat, vendor, center of screen}
      }
    });

    // [ext] mapas não têm preço de troca e build para juntar numa decisão
    const showDecision = computed(
      () =>
        !isBrowserShown.value &&
        (itemViews.halfRem.value !== null || itemViews.tabbed.value) &&
        !!item.value?.isOk() &&
        !isWaystone(item.value.value as ParsedItem),
    );
    const joint = createJointView(
      computed(() => showDecision.value || compact.value),
      computed(() => showDecision.value && itemViews.halfRem.value !== null),
    );
    provide(JOINT_VIEW, joint);

    watch(isBrowserShown, (isShown) => {
      if (isShown) {
        wm.setFlag(props.config.wmId, "hide-on-blur", false);
        wm.setFlag(props.config.wmId, "invisible-on-blur", true);
      } else {
        wm.setFlag(props.config.wmId, "invisible-on-blur", false);
        wm.setFlag(props.config.wmId, "hide-on-blur", true);
      }
    });

    function closePriceCheck() {
      if (AppConfig().overlayAlwaysClose) {
        Host.sendEvent({
          name: "OVERLAY->MAIN::focus-game",
          payload: undefined,
        });
      } else if (isBrowserShown.value || !Host.isElectron) {
        wm.hide(props.config.wmId);
      } else {
        Host.sendEvent({
          name: "OVERLAY->MAIN::focus-game",
          payload: undefined,
        });
      }
    }

    function openLeagueSelection() {
      const settings = wm.widgets.value.find((w) => w.wmType === "settings")!;
      wm.setFlag(settings.wmId, `settings::widget=${props.config.wmId}`, true);
      wm.show(settings.wmId);
    }

    const iframeEl = shallowRef<HTMLIFrameElement | null>(null);

    function showBrowser(url: string) {
      wm.setFlag(props.config.wmId, "has-browser", true);
      nextTick(() => {
        iframeEl.value!.src = url;
      });
    }

    function closeBrowser() {
      wm.setFlag(props.config.wmId, "has-browser", false);
    }

    provide<(url: string) => void>("builtin-browser", showBrowser);

    const { t } = useI18n();

    return {
      t,
      WINDOW_WIDTH_REM, // [ext]
      windowRem, // [ext]
      compact, // [ext]
      canCompact, // [ext]
      halfRem: itemViews.halfRem, // [ext]
      halfWidth, // [ext]
      framedSell, // [ext]
      joint, // [ext]
      showDecision, // [ext]
      DECISION_HEIGHT, // [ext]
      tabbed: itemViews.tabbed, // [ext]
      itemTab: itemViews.tab, // [ext]
      clickPosition,
      isBrowserShown,
      iframeEl,
      closePriceCheck,
      title,
      stableOrbCost,
      xchgRateCurrency,
      xchgRateLoading,
      showCheckPos,
      checkPosition,
      item,
      advancedCheck,
      handleIdentification,
      overlayKey,
      isLeagueSelected,
      openLeagueSelection,
    };
  },
});
</script>

<style scoped>
.ext-pc-frame {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
}
.ext-pc-frame--compact {
  height: auto;
  max-height: 100%;
  align-self: flex-start;
}
/* Com a build ao lado, a janela vai só até onde o conteúdo vai. */
.ext-pc-frame--fit {
  height: auto;
  max-height: 100%;
  align-self: flex-start;
}
.ext-pc-shell {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  min-width: 0;
}
.ext-pc-body {
  display: flex;
  flex-direction: row;
  flex: 1;
  min-height: 0;
  min-width: 0;
}
/* [ext] Três quadros sobre o fundo escuro: o vão entre eles diz onde um acaba e o outro começa. */
.ext-pc-shell--framed {
  --pc-room: calc(100vh - 20px);
  gap: var(--ext-space-3);
  max-height: var(--pc-room);
  background: var(--ext-bg);
}
.ext-pc-shell--framed > .ext-pc-body {
  flex: 0 1 auto;
  gap: var(--ext-space-3);
}
/* Nunca mais que 40% do que sobra embaixo da decisão: a build fica com o resto. */
.ext-pc-craft {
  flex: none;
  max-height: calc((var(--pc-room) - v-bind(DECISION_HEIGHT)) * 0.4);
}
/* Os dois quadros de cima terminam juntos, mesmo com pouco a dizer sobre o preço. */
.ext-pc-sell--framed {
  align-self: stretch;
  height: auto;
  background: var(--ext-panel-surface);
}
.ext-pc-sell-inner {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}
/* A lista de anúncios rola aqui dentro e nada dela passa para o quadro de baixo. */
.ext-pc-sell__body {
  position: relative;
  overflow: hidden;
  padding: var(--ext-space-4) var(--ext-space-3) var(--ext-space-4)
    var(--ext-space-4);
}
.ext-pc-sell__utility {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  min-width: 0;
}
.ext-pc-sell__meta {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  min-height: var(--ext-control-sm);
  padding: 0 var(--ext-control-sm-pad);
  border: 1px solid transparent;
  border-radius: var(--ext-radius);
  background: transparent;
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
  cursor: pointer;
}
.ext-pc-sell__meta:hover {
  background: var(--ext-hover);
  color: var(--ext-gold);
}
</style>
