<template>
  <ol class="ext-next-upgrade__list">
    <li v-for="row in rows" :key="row.id">
      <div class="ext-next-upgrade__head">
        <img v-if="row.icon" :src="row.icon" alt="" />
        <span class="ext-next-upgrade__name"
          >{{ row.name
          }}<small v-for="part in row.meta" :key="part">{{ part }}</small></span
        >
        <AppBadge
          :tone="row.useful ? 'good' : 'muted'"
          :label="t('next_upgrade.useful', { n: row.useful })"
          :hint="t('next_upgrade.useful_hint')"
        />
        <PriceTag
          class="ext-next-upgrade__price"
          :amount="row.amount"
          :currency="row.currency"
        />
        <HideoutTravelButton
          v-if="travelEnabled && row.hideoutToken"
          :id="row.id"
          :token="row.hideoutToken"
        />
        <AppButton
          v-else-if="row.buyUrl"
          small
          :href="row.buyUrl"
          icon="external"
          :hint="t('next_upgrade.buy_title')"
          :label="t('next_upgrade.buy')"
        />
      </div>
      <ul class="ext-next-upgrade__mods">
        <li
          v-for="(mod, modIndex) in row.mods"
          :key="modIndex"
          :data-dim="!mod.reasons.length"
        >
          <span>{{ mod.text }}</span>
          <AppBadge
            v-for="(reason, reasonIndex) in mod.reasons"
            :key="reasonIndex"
            :tone="reason.kind === 'priority' ? 'gold' : 'muted'"
            :label="reasonText(reason)"
          />
        </li>
      </ul>
    </li>
  </ol>
</template>

<script setup lang="ts">
import { AppBadge, AppButton } from "../components";
import { useExtI18n } from "../i18n";
import { useWorkshopSteps } from "../upgrade/workshop-steps";
import { travelEnabled } from "./hideout-travel";
import HideoutTravelButton from "./HideoutTravelButton.vue";
import PriceTag from "./PriceTag.vue";
import type { UpgradeRow } from "./use-upgrade-rows";

defineProps<{ rows: UpgradeRow[] }>();

const { t } = useExtI18n();
const { reasonText } = useWorkshopSteps();
</script>

<style scoped>
/* O Ctrl+D não rola: a lista rola sozinha para não empurrar os filtros para fora. */
.ext-next-upgrade__list {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
  max-height: min(24rem, 40vh);
  margin: 0;
  padding: 0 var(--ext-space-2) 0 0;
  overflow-y: auto;
  list-style: none;
}
.ext-next-upgrade__list > li {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
  padding: var(--ext-space-3);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-next-upgrade__head {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-next-upgrade__head img {
  width: 1.75rem;
  height: 1.75rem;
  object-fit: contain;
}
.ext-next-upgrade__name {
  flex: 1;
  min-width: 0;
  color: var(--ext-rarity-rare);
}
.ext-next-upgrade__name small {
  margin-inline-start: var(--ext-space-2);
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}
.ext-next-upgrade__price {
  color: var(--ext-gold);
  font-size: var(--ext-text-lg);
  font-weight: 600;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.ext-next-upgrade__mods {
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--ext-rarity-magic);
  font-size: 0.8125rem;
}
.ext-next-upgrade__mods li {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--ext-space-1) var(--ext-space-1);
}
.ext-next-upgrade__mods li[data-dim="true"] {
  opacity: var(--ext-dim);
}
</style>
