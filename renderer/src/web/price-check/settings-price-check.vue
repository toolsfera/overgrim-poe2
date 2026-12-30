<template>
  <div class="ext-theme ext-settings">
    <AppSection :title="t('ext.settings.page.league')">
      <template v-if="!leagues.error.value">
        <p v-if="leagues.isLoading.value" class="ext-settings__hint">
          {{ t("app.leagues_loading") }}
        </p>
        <div v-else-if="leagues.list.value.length" class="ext-settings__choice">
          <span
            >{{ t("league") }}<unsaved-dot :obj="config" k="leagueId"
          /></span>
          <div class="ext-settings__options">
            <ui-radio
              v-for="league of leagues.list.value"
              :key="league.id"
              v-model="leagueId"
              :value="league.id"
              >{{ league.text }}</ui-radio
            >
          </div>
        </div>
        <AppField
          v-if="leagues.list.value.length"
          :label="t('settings.private_league')"
          ><AppInput v-model="customLeagueId" placeholder="My League (PL12345)"
        /></AppField>
        <AppButton
          small
          class="ext-settings__action"
          icon="refresh"
          :label="t('Refresh')"
          :loading="leagues.isLoading.value"
          @click="leagues.load"
        />
      </template>
      <ui-error-box v-else>
        <template #name>{{ t("app.leagues_failed") }}</template>
        <p>{{ t("app.leagues_failed_help_alt") }}</p>
        <template #actions
          ><button class="btn" @click="leagues.load">
            {{ t("Retry") }}
          </button></template
        >
      </ui-error-box>
      <AppField
        :label="t('settings.account_name')"
        :dirty="isFieldDirty(config, 'accountName')"
      >
        <AppInput v-model="accountName" />
      </AppField>
    </AppSection>
    <PriceViewSection :config="config" />
    <AppSection :title="t('ext.settings.page.search')">
      <div class="ext-settings__choice">
        <span
          >{{ t(":fill_rolls")
          }}<unsaved-dot :obj="priceWidget" k="searchStatRange"
        /></span>
        <div class="ext-settings__options">
          <span class="ext-settings__unit"
            >+-
            <AppInput
              v-model.number="searchStatRange"
              class="ext-settings__number"
              type="number"
            />
            %</span
          >
          <ui-radio v-model="searchStatRange" :value="0">{{
            t(":fill_roll_exact")
          }}</ui-radio>
        </div>
      </div>
      <div class="ext-settings__choice">
        <span
          >{{ t(":core_currency")
          }}<unsaved-dot :obj="priceWidget" k="coreCurrency"
        /></span>
        <div class="ext-settings__options">
          <ui-radio
            v-for="currency of availableCoreCurrencies"
            :key="currency.id"
            v-model="coreCurrency"
            :value="currency.id"
          >
            <ui-item-img
              :icon="currency.icon"
              overflow-hidden
              class="h-8 w-8"
            />{{ t(currency.text) }}</ui-radio
          >
        </div>
      </div>
      <div class="ext-settings__choice">
        <span
          >{{ t(":default_settings")
          }}<unsaved-dot
            :dirty="
              isFieldDirty(priceWidget, 'defaultCurrency') ||
              isFieldDirty(priceWidget, 'listingType')
            "
        /></span>
        <online-filter-core
          class="ext-settings__filters"
          api="trade"
          context="settings"
          :filters="onlineFilter"
        />
      </div>
      <div class="ext-settings__switches">
        <AppSwitch v-model="activateStockFilter"
          >{{ t(":select_stock")
          }}<unsaved-dot :obj="priceWidget" k="activateStockFilter"
        /></AppSwitch>
        <AppSwitch v-model="defaultAllSelected"
          >{{ t(":default_all_selected")
          }}<unsaved-dot :obj="priceWidget" k="defaultAllSelected"
        /></AppSwitch>
        <AppSwitch v-model="alwaysShowTier"
          >{{ t(":always_show_tier")
          }}<unsaved-dot :obj="priceWidget" k="alwaysShowTier"
        /></AppSwitch>
        <AppSwitch v-model="showItemCheck"
          >{{ t(":show_item_check_links")
          }}<unsaved-dot :obj="priceWidget" k="showItemCheck"
        /></AppSwitch>
        <AppSwitch v-model="showCursor"
          >{{ t(":cursor_pos") }}<unsaved-dot :obj="priceWidget" k="showCursor"
        /></AppSwitch>
        <AppSwitch v-model="requestPricePrediction"
          ><span>{{ t(":show_prediction") }} www.poeprices.info</span
          ><unsaved-dot :obj="priceWidget" k="requestPricePrediction"
        /></AppSwitch>
        <AppSwitch v-model="builtinBrowser"
          >{{ t(":enable_browser")
          }}<unsaved-dot :obj="priceWidget" k="builtinBrowser"
        /></AppSwitch>
      </div>
      <AppCallout
        v-if="builtinBrowser"
        tone="warn"
        :text="t(':builtin_browser_warning')"
      />
    </AppSection>
    <AppSection :title="t('ext.settings.page.listings')">
      <div class="ext-settings__choice">
        <span
          >{{ t(":show_seller")
          }}<unsaved-dot :obj="priceWidget" k="showSeller"
        /></span>
        <div class="ext-settings__options">
          <ui-radio v-model="showSeller" :value="false">{{ t("No") }}</ui-radio>
          <ui-radio v-model="showSeller" value="account">{{
            t("settings.account_name")
          }}</ui-radio>
          <ui-radio v-model="showSeller" value="ign">{{
            t("settings.last_char_name")
          }}</ui-radio>
        </div>
      </div>
      <p class="ext-settings__hint">{{ t(":highlight_hint") }}</p>
      <div class="ext-settings__choice">
        <span
          >{{ t(":use_tooltip_hover")
          }}<unsaved-dot :obj="priceWidget" k="itemHoverTooltip"
        /></span>
        <div class="ext-settings__options">
          <ui-radio v-model="tooltipHover" value="off">{{
            t(":use_tooltip_off")
          }}</ui-radio>
          <ui-radio v-model="tooltipHover" value="keybind">{{
            t(":use_tooltip_keybind")
          }}</ui-radio>
          <ui-radio v-model="tooltipHover" value="always">{{
            t(":use_tooltip_always")
          }}</ui-radio>
        </div>
      </div>
      <div class="ext-settings__choice">
        <span
          >{{ t(":show_volume")
          }}<unsaved-dot :obj="priceWidget" k="currencyVolume"
        /></span>
        <div class="ext-settings__options">
          <ui-radio v-model="currencyVolume" value="none">{{
            t("None")
          }}</ui-radio>
          <ui-radio v-model="currencyVolume" value="value">{{
            t("Currency / Hour")
          }}</ui-radio>
          <ui-radio v-model="currencyVolume" value="item">{{
            t("Items / Hour")
          }}</ui-radio>
          <ui-radio v-model="currencyVolume" value="both">{{
            t("Both")
          }}</ui-radio>
        </div>
      </div>
    </AppSection>
    <AppSection
      :title="t('ext.settings.page.trade_load')"
      :intro="t('ext.settings.page.trade_load_intro')"
    >
      <div class="ext-settings__switches">
        <AppSwitch
          :model-value="collapseListings === 'app'"
          @update:model-value="collapseListings = $event ? 'app' : 'api'"
          >{{ t(":accurate_collapsed")
          }}<unsaved-dot :obj="priceWidget" k="collapseListings"
        /></AppSwitch>
      </div>
      <div v-if="hotkeyQuick || hotkeyLocked" class="ext-settings__choice">
        <span
          >{{ t(":auto_search")
          }}<unsaved-dot
            :dirty="
              isFieldDirty(priceWidget, 'smartInitialSearch') ||
              isFieldDirty(priceWidget, 'lockedInitialSearch')
            "
        /></span>
        <div class="ext-settings__options">
          <AppSwitch
            v-if="hotkeyQuick"
            v-model="smartInitialSearch"
            :label="hotkeyQuick"
          /><AppSwitch
            v-if="hotkeyLocked"
            v-model="lockedInitialSearch"
            :label="hotkeyLocked"
          />
        </div>
      </div>
      <AppField
        :label="t(':extra_delay')"
        :dirty="isFieldDirty(priceWidget, 'apiLatencySeconds')"
      >
        <span class="ext-settings__unit"
          ><AppInput
            v-model.number="apiLatencySeconds"
            class="ext-settings__number"
            type="number"
          />
          {{ t("seconds") }}</span
        >
      </AppField>
    </AppSection>
    <AppSection :title="t('ext.settings.page.fine')">
      <AppField
        :label="t(':initial_delay')"
        :dirty="isFieldDirty(priceWidget, 'initialDelay')"
      >
        <span class="ext-settings__unit"
          ><AppInput
            v-model.number="initialDelay"
            class="ext-settings__number"
            type="number"
          />
          {{ t("milliseconds") }}</span
        >
      </AppField>
      <!-- keep this at bottom -->
      <div class="ext-settings__choice">
        <span
          >{{ t(":saved_augments")
          }}<unsaved-dot :obj="priceWidget" k="savedAugments"
        /></span>
        <template v-for="group in savedAugments" :key="group[0]"
          ><div v-if="group[1].length" class="ext-settings__options">
            <AppButton
              small
              icon-only
              variant="ghost"
              icon="close"
              :label="t('ext.tooltips.remove')"
              @click="removeAugmentByName(group[0])"
            />
            <span>{{ group[0] }}</span>
            <ui-item-img
              v-for="(aug, i) in group[1]"
              :key="i"
              :icon="aug ? aug.icon : '/images/augments/empty-socket.png'"
              :title="aug ? aug.augment : 'empty'"
              class="h-8 w-8"
            /></div
        ></template>
      </div>
    </AppSection>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from "vue";
import { useI18nNs } from "@/web/i18n";
import UiRadio from "@/web/ui/UiRadio.vue";
import {
  AppButton,
  AppField,
  AppInput,
  AppCallout,
  AppSection,
  AppSwitch,
} from "@/ext/ui/components"; // [ext]
import UiErrorBox from "@/web/ui/UiErrorBox.vue";
import { configModelValue, configProp, findWidget } from "../settings/utils.js";
import type { PriceCheckWidget } from "@/web/overlay/interfaces";
import { useLeagues } from "../background/Leagues";
import { getAugmentNameByRef } from "./filters/fill-augments.js";
import { usePoeninja } from "../background/Prices.js";
import UiItemImg from "../ui/UiItemImg.vue";
import OnlineFilterCore from "./trade/OnlineFilterCore.vue";
import { ItemFilters } from "./filters/interfaces.js";
import { AUGMENT_DATA_BY_AUGMENT } from "@/assets/data/index.js";
import { isFieldDirty } from "@/ext/ui/settings/unsaved/unsaved-store"; // [ext]
import PriceViewSection from "@/ext/ui/settings/PriceViewSection.vue"; // [ext]

export default defineComponent({
  name: "price_check.name",
  components: {
    UiRadio,
    UiErrorBox,
    UiItemImg,
    OnlineFilterCore,
    PriceViewSection,
    AppButton,
    AppField,
    AppInput,
    AppCallout,
    AppSection,
    AppSwitch,
  },
  props: configProp(),
  setup(props) {
    const configWidget = computed(() =>
      findWidget<PriceCheckWidget>("price-check", props.config)!,
    );

    const leagues = useLeagues();
    const { availableCoreCurrencies } = usePoeninja();
    const { t } = useI18nNs("price_check");

    return {
      t,
      priceWidget: configWidget, // [ext] pontinho de "não salvo"
      isFieldDirty, // [ext]
      leagueId: configModelValue(() => props.config, "leagueId"),
      customLeagueId: computed<string>({
        get: () =>
          !leagues.list.value.some(
            (league) => league.id === props.config.leagueId,
          )
            ? (props.config.leagueId ?? "")
            : "",
        set: (value) => {
          props.config.leagueId = value;
        },
      }),
      accountName: configModelValue(() => props.config, "accountName"),
      showSeller: configModelValue(() => configWidget.value, "showSeller"),
      activateStockFilter: configModelValue(
        () => configWidget.value,
        "activateStockFilter",
      ),
      showCursor: configModelValue(() => configWidget.value, "showCursor"),
      builtinBrowser: configModelValue(
        () => configWidget.value,
        "builtinBrowser",
      ),
      requestPricePrediction: configModelValue(
        () => configWidget.value,
        "requestPricePrediction",
      ),
      collapseListings: configModelValue(
        () => configWidget.value,
        "collapseListings",
      ),
      hotkeyQuick: computed(() =>
        configWidget.value.hotkey
          ? `${configWidget.value.hotkeyHold} + ${configWidget.value.hotkey}`
          : null,
      ),
      hotkeyLocked: computed(() => configWidget.value.hotkeyLocked),
      smartInitialSearch: configModelValue(
        () => configWidget.value,
        "smartInitialSearch",
      ),
      lockedInitialSearch: configModelValue(
        () => configWidget.value,
        "lockedInitialSearch",
      ),
      coreCurrency: configModelValue(() => configWidget.value, "coreCurrency"),
      currencyVolume: configModelValue(
        () => configWidget.value,
        "currencyVolume",
      ),
      searchStatRange: computed<number>({
        get() {
          return configWidget.value.searchStatRange;
        },
        set(value) {
          if (typeof value !== "number") return;

          if (value >= 0 && value <= 50) {
            configWidget.value.searchStatRange = value;
          }
        },
      }),
      apiLatencySeconds: computed<number>({
        get() {
          return configWidget.value.apiLatencySeconds;
        },
        set(value) {
          if (typeof value !== "number") return;

          configWidget.value.apiLatencySeconds = Math.min(
            Math.max(value, 0.5),
            10,
          );
        },
      }),
      defaultAllSelected: configModelValue(
        () => configWidget.value,
        "defaultAllSelected",
      ),
      leagues,
      availableCoreCurrencies,
      tooltipHover: configModelValue(
        () => configWidget.value,
        "itemHoverTooltip",
      ),
      alwaysShowTier: configModelValue(
        () => configWidget.value,
        "alwaysShowTier",
      ),
      initialDelay: computed<number>({
        get() {
          return configWidget.value.initialDelay;
        },
        set(value) {
          if (typeof value !== "number") return;

          configWidget.value.initialDelay = Math.min(Math.max(value, 5), 400);
        },
      }),
      getAugmentNameByRef,
      onlineFilter: {
        get league() {
          return props.config.leagueId!;
        },
        get offline() {
          return false;
        },
        get listed() {
          return null;
        },
        get onlineInLeague() {
          return false;
        },
        get currency() {
          return configWidget.value.defaultCurrency;
        },
        set currency(value) {
          configWidget.value.defaultCurrency = value;
        },
        get listingType() {
          return configWidget.value.listingType;
        },
        set listingType(value) {
          configWidget.value.listingType = value;
        },
        collapseListings: "api",
      } satisfies ItemFilters["trade"],
      savedAugments: computed(() =>
        Object.entries(configWidget.value.savedAugments).map(
          ([keys, arr]) =>
            [
              keys,
              arr.map((aug) =>
                aug ? AUGMENT_DATA_BY_AUGMENT[aug]?.at(0) : null,
              ),
            ] as const,
        ),
      ),
      removeAugmentByName(name: string) {
        configWidget.value.savedAugments[name] = [];
      },
      showItemCheck: configModelValue(
        () => configWidget.value,
        "showItemCheck",
      ),
    };
  },
});
</script>
