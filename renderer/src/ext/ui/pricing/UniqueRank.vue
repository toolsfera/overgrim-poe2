<template>
  <div v-if="visible" class="ext-theme ext-urank">
    <p v-if="error" class="ext-urank__muted">
      {{ t("uniques.load_error", [error]) }}
    </p>
    <template v-else-if="ranking">
      <template v-if="match">
        <p class="ext-urank__head">
          <span :title="t(`uniques.tier_hint.${match.entry.tier}`)">{{
            t("uniques.rank_line", {
              rank: match.entry.rank,
              total: ranking.ranked.length,
              tier: match.entry.tier,
            })
          }}</span>
          <span class="ext-urank__price">{{
            t("uniques.rank_price", { price })
          }}</span>
          <AppIcon
            name="warning"
            v-if="thin"
            class="ext-urank__thin"
            :title="t('uniques.thin')"
            :aria-label="t('uniques.thin')"
          />
        </p>
        <ItemDestination v-if="destination" :destination="destination" />
      </template>
      <p v-else class="ext-urank__muted">{{ t("uniques.not_ranked") }}</p>
    </template>
  </div>
</template>

<script lang="ts">
export default { name: "ExtUniqueRank" };
</script>

<script setup lang="ts">
import AppIcon from "../components/ui/AppIcon.vue";
import { computed } from "vue";
import type { ParsedItem } from "@/parser";
import { ItemRarity } from "@/parser";
import { AppConfig } from "../../adapters/ee2/config";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import {
  destinationInput,
  hasDestination,
} from "../../adapters/ee2-item/item-slot";
import { itemDestination } from "../../core/pricing/item-destination";
import {
  DEFAULT_RANKING_RULES,
  findInRanking,
  uniqueValue,
} from "../../core/uniques/ranking";
import { useExtI18n } from "../i18n";
import { formatUniquePrice } from "../uniques/format";
import { useUniqueRanking } from "../uniques/use-unique-ranking";
import ItemDestination from "./ItemDestination.vue";

/** Posição de um único no ranking de mercado, dentro do price check do EE2. */
const props = defineProps<{ item: ParsedItem }>();

const { t, locale } = useExtI18n();
const { ranking, snapshot, error, refresh } = useUniqueRanking();

const visible = computed(
  () =>
    getAddonSettings(AppConfig()).priceCheck.showUniqueRank &&
    props.item.rarity === ItemRarity.Unique &&
    props.item.info.unique !== undefined,
);

if (visible.value && !ranking.value) {
  refresh().catch((failure: unknown) => (error.value = String(failure)));
}

const match = computed(() => {
  const base = props.item.info.unique?.base;

  if (!ranking.value || !base) {
    return undefined;
  }

  return findInRanking(ranking.value, {
    name: props.item.info.refName,
    base,
    corrupted: Boolean(props.item.isCorrupted),
  });
});

const price = computed(() => {
  if (!match.value) {
    return "";
  }

  const divine = match.value.line?.divine ?? match.value.entry.divine;
  return formatUniquePrice(
    divine,
    snapshot.value?.rates ?? {},
    t,
    locale.value,
  );
});

const thin = computed(() => {
  if (!match.value) {
    return false;
  }

  const listings = match.value.line?.listings ?? match.value.entry.listings;
  return listings < DEFAULT_RANKING_RULES.reliableListings;
});

const destination = computed(() =>
  match.value && hasDestination(props.item)
    ? itemDestination(
        destinationInput(props.item, uniqueValue(match.value.adjusted)),
      )
    : null,
);
</script>

<style scoped>
.ext-urank {
  margin-bottom: var(--ext-space-3);
  padding: var(--ext-space-2) var(--ext-space-3);
  background: var(--ext-panel-surface);
  font-size: 0.875rem;
}
.ext-urank__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--ext-space-3);
  margin: 0;
}
.ext-urank__price {
  color: var(--ext-gold);
}
.ext-urank__thin {
  color: var(--ext-verdict-caution);
  font-size: 0.75rem;
}
.ext-urank__muted {
  margin: 0;
  color: var(--ext-muted);
}
</style>
