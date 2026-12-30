<template>
  <article class="ext-ud">
    <AppDetailHeader
      unique
      :image="row.icon"
      :title="row.label"
      :note="
        [row.label === row.name ? '' : row.name, row.base]
          .filter(Boolean)
          .join(', ')
      "
    >
      <template #actions>
        <BuyButton :item="row.name" kind="unique" :label="t('uniques.buy')" />
      </template>
    </AppDetailHeader>
    <section class="ext-part ext-ud__numbers">
      <AppKeyFigures :figures="figures">
        <template #default="{ figure }">
          <PriceTag v-if="figure.value === 'price'" :divines="row.divine" />
          <template v-else>{{ figure.value }}</template>
        </template>
      </AppKeyFigures>
      <p v-if="row.thin" class="ext-ud__muted">{{ t("uniques.thin") }}</p>
    </section>

    <section
      v-if="
        row.fit.worn ||
        row.fit.guideFrom !== undefined ||
        row.fit.matches.length
      "
      class="ext-part"
      data-tone="goal"
    >
      <h4>{{ t("uniques.in_build") }}</h4>
      <p v-if="row.fit.worn" class="ext-line">
        <AppIcon name="check" />
        {{ t("uniques.fit.worn") }}
      </p>
      <p v-else-if="row.fit.guideFrom !== undefined" class="ext-line">
        <AppIcon name="star" />
        {{ t("uniques.fit.guide", [row.fit.guideFrom]) }}
      </p>
      <p v-if="row.fit.matches.length" class="ext-line">
        <AppIcon name="person" />
        {{ t("uniques.fit.matches", { list: matches }) }}
      </p>
    </section>

    <section v-if="row.mods" class="ext-part">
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
        <ul class="ext-ud__mods">
          <li v-for="(line, i) in row.mods.variants" :key="`v${i}`">
            <UniqueModLine :line="line" />
          </li>
        </ul>
      </template>
    </section>
    <section
      v-if="row.othersText || row.mods?.source"
      class="ext-part ext-ud__muted"
    >
      <p v-if="row.othersText">{{ row.othersText }}</p>
      <p v-if="row.mods?.source">
        {{ t("uniques.drop_source", [row.mods.source]) }}
      </p>
    </section>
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
import { AppKeyFigures, AppIcon, AppDetailHeader } from "../components";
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
const figures = computed(() => [
  { label: t("uniques.col_price"), value: "price" },
  { label: t("uniques.col_listings"), value: props.row.listings },
  {
    label: t("uniques.col_trend"),
    value: props.row.trend,
    tone: ({ up: "good", down: "bad", flat: undefined } as const)[
      props.row.trendSign
    ],
  },
]);
</script>

<style scoped>
.ext-ud .ext-ud__numbers {
  padding-top: 0;
}
.ext-ud__muted {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-ud__mods {
  display: grid;
  gap: var(--ext-space-2);
  color: var(--ext-rarity-magic);
}
.ext-ud__implicit {
  color: var(--ext-ink);
}
</style>
