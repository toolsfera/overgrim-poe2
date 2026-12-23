<template>
  <article class="ext-ud">
    <header>
      <ExtSlot size="5rem" :image="row.icon" icon="gem" />
      <div>
        <h3>{{ row.label }}</h3>
        <span v-if="row.label !== row.name" class="ext-ud__muted">{{
          row.name
        }}</span>
        <span class="ext-ud__muted">{{ row.base }}</span>
      </div>
    </header>

    <p v-if="row.fit.worn" class="ext-line ext-ud__fit">
      <ExtIcon name="check" />
      {{ t("uniques.fit.worn") }}
    </p>
    <p v-else-if="row.fit.guideFrom !== undefined" class="ext-line ext-ud__fit">
      <ExtIcon name="star" />
      {{ t("uniques.fit.guide", [row.fit.guideFrom]) }}
    </p>
    <p v-if="row.fit.matches.length" class="ext-line ext-ud__fit">
      <ExtIcon name="person" />
      {{ t("uniques.fit.matches", { list: matches }) }}
    </p>

    <dl>
      <div>
        <dt>{{ t("uniques.col_price") }}</dt>
        <dd><PriceTag :divines="row.divine" /></dd>
      </div>
      <div>
        <dt>{{ t("uniques.col_listings") }}</dt>
        <dd>{{ row.listings }}</dd>
      </div>
      <div>
        <dt>{{ t("uniques.col_trend") }}</dt>
        <dd :data-trend="row.trendSign">{{ row.trend }}</dd>
      </div>
    </dl>
    <p v-if="row.thin" class="ext-ud__muted">{{ t("uniques.thin") }}</p>

    <template v-if="row.mods">
      <ul class="ext-ud__mods">
        <li
          v-for="(line, i) in row.mods.implicits"
          :key="`i${i}`"
          class="ext-ud__implicit"
        >
          <UniqueModLine :line="line" />
        </li>
        <li v-for="(line, i) in row.mods.mods" :key="`m${i}`">
          <UniqueModLine :line="line" />
        </li>
      </ul>
      <template v-if="row.mods.variants.length">
        <p class="ext-ud__muted">{{ t("uniques.variants") }}</p>
        <ul class="ext-ud__mods ext-ud__mods--variants">
          <li v-for="(line, i) in row.mods.variants" :key="`v${i}`">
            <UniqueModLine :line="line" />
          </li>
        </ul>
      </template>
    </template>
    <p v-if="row.othersText" class="ext-ud__muted">{{ row.othersText }}</p>
    <p v-if="row.mods?.source" class="ext-ud__muted">
      {{ t("uniques.drop_source", [row.mods.source]) }}
    </p>

    <BuyButton :item="row.name" kind="unique" :label="t('uniques.buy')" />
  </article>
</template>

<script lang="ts">
import type { UniqueFit } from "./use-unique-fit";
import type { UniqueModLineView } from "./UniqueModLine.vue";

/** Um único da lista, já com os textos na língua da tela. */
export interface UniqueRow {
  rank: number;
  name: string;
  tier: string;
  label: string;
  base: string;
  icon?: string;
  divine: number;
  listings: string;
  thin: boolean;
  trend: string;
  trendSign: "up" | "down" | "flat";
  othersText?: string;
  fit: UniqueFit;
  mods?: {
    implicits: UniqueModLineView[];
    mods: UniqueModLineView[];
    variants: UniqueModLineView[];
    source?: string | null;
  };
}
export default { name: "ExtUniqueDetail" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { ExtIcon, ExtSlot } from "../components";
import { useExtI18n } from "../i18n";
import { plainPriority, usePriorityLabel } from "../pricing/priority-label";
import PriceTag from "../pricing/PriceTag.vue";
import BuyButton from "../trade/BuyButton.vue";
import UniqueModLine from "./UniqueModLine.vue";

/** A ficha de um único: para que serve na sua build, quanto custa, o que faz e onde comprar. */
const props = defineProps<{ row: UniqueRow }>();
const { t } = useExtI18n();
const priorityLabel = usePriorityLabel();
const matches = computed(() =>
  props.row.fit.matches
    .map((priority) => plainPriority(priorityLabel(priority)))
    .join(", "),
);
</script>

<style scoped>
.ext-ud {
  display: grid;
  gap: var(--ext-space-3);
  align-content: start;
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-ud header {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-ud header > div {
  display: grid;
  line-height: 1.35;
}
.ext-ud h3 {
  margin: 0;
  color: var(--ext-rarity-unique);
  font: normal 1.125rem var(--ext-font-display);
}
.ext-ud p {
  margin: 0;
}
.ext-ud__muted {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-ud__fit {
  color: var(--ext-gold);
  font-size: 0.875rem;
}
.ext-ud dl {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-4);
  margin: 0;
}
.ext-ud dt {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-ud dd {
  margin: 0;
}
.ext-ud [data-trend="up"] {
  color: var(--ext-verdict-run);
}
.ext-ud [data-trend="down"] {
  color: var(--ext-verdict-skip);
}
.ext-ud__mods {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  color: var(--ext-rarity-magic);
  font-size: 0.875rem;
  list-style: none;
}
.ext-ud__mods--variants {
  padding-left: var(--ext-space-3);
  border-left: 1px solid var(--ext-line);
}
.ext-ud__implicit {
  color: var(--ext-ink);
}
.ext-ud > .ext-button {
  justify-self: start;
}
</style>
