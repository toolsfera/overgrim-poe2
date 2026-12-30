<template>
  <section class="hl">
    <header>
      <h3 class="hl-title">{{ t("loot_filter.market.title") }}</h3>
      <p class="hl-note">{{ t("loot_filter.market.intro") }}</p>
    </header>

    <div class="lf-market__bar">
      <AppSwitch v-model="marketAlways">{{
        t("loot_filter.market.toggle")
      }}</AppSwitch>
      <label class="lf-market__min">
        {{ t("loot_filter.market.from") }}
        <AppInput
          type="number"
          min="1"
          step="1"
          width="4.5rem"
          :model-value="marketMinDivine"
          :aria-label="t('loot_filter.market.min_label')"
          @change="setMin"
        />
        {{ t("loot_filter.market.unit") }}
      </label>
      <span class="lf-market__prices">
        <span v-if="prices" class="hl-detail">{{
          t("loot_filter.market.updated", {
            league: prices.league,
            date: updatedAt,
          })
        }}</span>
        <AppButton
          :disabled="refreshing || resting"
          :title="
            resting && !refreshing
              ? t('loot_filter.market.refresh_wait')
              : undefined
          "
          @click="refresh"
        >
          <AppIcon
            name="refresh"
            class="lf-market__rotate"
            :spin="refreshing"
          />{{
            t(`loot_filter.market.${refreshing ? "refreshing" : "refresh"}`)
          }}
        </AppButton>
      </span>
    </div>

    <p v-if="refreshFailed && !refreshing" class="hl-note" role="status">
      {{ t("loot_filter.market.refresh_failed") }}
    </p>
    <p v-if="effect" class="hl-note" role="status">{{ effect }}</p>

    <p v-if="!prices" class="hl-note" role="status">
      {{ t(`loot_filter.market.${refreshing ? "loading" : "no_prices"}`) }}
    </p>
    <p v-else-if="!groups.length" class="hl-note">
      {{ t("loot_filter.market.empty") }}
    </p>
    <section v-for="group in groups" :key="group.id">
      <h4 class="lf-market__group">
        {{ t(`loot_filter.market.${group.id}`)
        }}<span class="hl-count">{{ group.rows.length }}</span>
      </h4>
      <ul class="hl-grid">
        <li v-for="row in group.rows" :key="row.key">
          <div
            class="hl-item hl-item--quiet lf-market__item"
            :class="{ 'hl-item--plain': !row.icon }"
          >
            <img
              v-if="row.icon"
              class="hl-icon"
              :src="row.icon"
              alt=""
              loading="lazy"
            />
            <div class="hl-body">
              <strong
                :class="{ 'lf-market__unique': row.base }"
                :title="row.label"
                >{{ row.label }}</strong
              >
              <span v-if="row.base" class="hl-detail">{{
                t("loot_filter.market.drops_as", { base: row.base })
              }}</span>
              <span
                v-if="row.hidden"
                class="hl-detail"
                :class="{ 'lf-market__hidden': !marketAlways }"
                ><AppIcon :name="marketAlways ? 'eye' : 'eye-off'" />{{
                  t(
                    `loot_filter.market.state.${marketAlways ? "protected" : "hidden"}`,
                  )
                }}</span
              >
            </div>
            <span class="lf-market__price">{{
              t("loot_filter.market.price", {
                value: formatNumber(row.divine, locale),
              })
            }}</span>
          </div>
        </li>
      </ul>
      <p v-if="group.id === 'uniques'" class="hl-note">
        {{ t("loot_filter.market.shared_base") }}
      </p>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { usePoeninja } from "../../adapters/ee2/prices";
import { itemIcon, uniqueIcon } from "../../adapters/ee2-data/crafting-text";
import { gemIcon } from "../../adapters/ee2-data/gem-text";
import { uniqueCatalog } from "../../adapters/ee2-data/known-uniques";
import { localizedBaseName } from "../../adapters/ee2-data/weapon-class";
import { marketTargets } from "../../core/loot-filter/market-protection";
import { formatNumber, intlLocale, useExtI18n } from "../i18n";
import {
  hiddenItemsAt,
  marketAlways,
  marketMinDivine,
  overrides,
} from "./loot-filter-store";
import { useMarketProtection } from "./use-market-protection";
import { AppButton, AppIcon, AppInput, AppSwitch } from "../components";

const { t, locale } = useExtI18n();
const { prices, refresh, refreshing, resting, refreshFailed } =
  useMarketProtection();
usePoeninja().queuePricesFetch();

const localUnique = uniqueCatalog().localName;

function setMin(event: Event) {
  const input = event.target as HTMLInputElement;
  const min = Number(input.value);

  if (min > 0) {
    marketMinDivine.value = min;
  } else {
    input.value = String(marketMinDivine.value);
  }
}

const pricey = computed(() =>
  (prices.value?.items ?? []).filter(
    (item) => item.divine >= marketMinDivine.value,
  ),
);
/** O que o filtro esconderia no rigor atual, sem a proteção. */
const hidden = computed(() =>
  hiddenItemsAt(
    overrides.value.strictness,
    marketTargets(pricey.value, marketMinDivine.value),
  ),
);

const groups = computed(() => {
  const rows = pricey.value.map(({ name, base, divine }) => ({
    key: `${name}|${base ?? ""}`,
    label: base ? (localUnique.get(name) ?? name) : localizedBaseName(name),
    base: base && localizedBaseName(base),
    divine,
    hidden: base ? hidden.value.bases.has(base) : hidden.value.items.has(name),
    icon: base
      ? (uniqueIcon(name) ?? itemIcon(base))
      : (itemIcon(name) ?? gemIcon(name)),
  }));
  return [
    { id: "uniques", rows: rows.filter((row) => row.base) },
    { id: "items", rows: rows.filter((row) => !row.base) },
  ].filter((group) => group.rows.length);
});

const effect = computed(() => {
  const length = groups.value
    .flatMap((group) => group.rows)
    .filter((row) => row.hidden).length;
  return (
    length &&
    t(
      `loot_filter.market.effect_${marketAlways.value ? "on" : "off"}`,
      {
        level: t(`loot_filter.level_${overrides.value.strictness}`),
        n: length,
      },
      length,
    )
  );
});

const updatedAt = computed(() =>
  new Date(prices.value?.at ?? 0).toLocaleString(intlLocale(locale.value), {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }),
);
</script>

<style scoped src="./highlights.css"></style>
<style scoped>
.lf-market__bar,
.lf-market__min,
.lf-market__prices {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
}
.lf-market__prices {
  margin-inline-start: auto;
  gap: var(--ext-space-3);
}
.lf-market__rotate {
  margin-inline-end: var(--ext-space-2);
}
.lf-market__group {
  margin: 0 0 var(--ext-space-2);
  color: var(--ext-ink);
}
.lf-market__item {
  grid-template-columns: 2rem minmax(0, 1fr) auto;
}
.lf-market__item.hl-item--plain {
  grid-template-columns: minmax(0, 1fr) auto;
}
.lf-market__unique {
  color: var(--ext-rarity-unique);
}
.lf-market__price {
  color: var(--ext-gold);
  white-space: nowrap;
}
.lf-market__hidden {
  color: var(--ext-verdict-skip);
}
</style>
