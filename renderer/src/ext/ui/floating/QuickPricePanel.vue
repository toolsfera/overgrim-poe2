<template>
  <section class="ext-theme ext-float ext-qp">
    <!-- Fora do overlay só ficam os itens guardados, com o preço: dá para vigiar jogando. -->
    <template v-if="active">
      <header>
        <h2>{{ t("floating.price.title") }}</h2>
        <ExtButton
          v-if="pins.length"
          small
          variant="ghost"
          icon="eraser"
          :label="t('floating.price.clear')"
          @click="clearPricePins"
        />
      </header>
      <ExtInput
        v-model="query"
        type="search"
        :placeholder="t('floating.price.search')"
        :aria-label="t('floating.price.search')"
        @keydown.enter="found[0] && keep(found[0])"
      />
    </template>

    <ul v-if="active && query.trim()" class="ext-float__list">
      <li v-for="row in foundRows" :key="row.key">
        <button
          type="button"
          class="ext-float__row"
          :title="t('floating.price.keep')"
          @click="keep(row.info)"
        >
          <ExtSlot size="2.25rem" :image="row.icon" icon="gem" />
          <span class="ext-float__name">
            {{ row.info.name }}
            <small>{{ row.detail }}</small>
          </span>
          <PriceTag :divines="row.price" />
        </button>
        <BuyButton :item="row.info.refName" :kind="row.kind" />
      </li>
      <li v-if="!foundRows.length">
        <ExtEmptyState
          compact
          scene="search"
          :headline="t('empty_state.search_headline')"
          :title="t('guides.no_results', [query.trim()])"
          :description="t('empty_state.search_description')"
        >
          <ExtButton
            small
            variant="ghost"
            icon="close"
            :label="t('empty_state.clear_search')"
            @click="query = ''"
          />
        </ExtEmptyState>
      </li>
    </ul>

    <ul v-else-if="pins.length" class="ext-float__list">
      <li v-for="row in pins" :key="row.key">
        <button
          type="button"
          class="ext-float__row"
          :title="t('floating.price.check')"
          @click="emit('check', $event, row.info)"
        >
          <ExtSlot size="2.25rem" :image="row.icon" icon="gem" />
          <span class="ext-float__name">
            {{ row.info.name }}
            <small v-if="active">{{ row.detail }}</small>
          </span>
          <PriceTag v-if="row.price" :divines="row.price" />
          <span v-else class="ext-float__muted">{{
            t("floating.price.none")
          }}</span>
        </button>
        <template v-if="active">
          <BuyButton :item="row.info.refName" :kind="row.kind" />
          <ExtButton
            icon-only
            small
            variant="ghost"
            icon="close"
            :label="t('floating.price.remove', [row.info.name])"
            @click="removePricePin(row.pin)"
          />
        </template>
      </li>
    </ul>
    <ExtEmptyState
      v-else-if="active"
      compact
      scene="price"
      :headline="t('empty_state.price_headline')"
      :title="t('empty_state.price_title')"
      :description="t('empty_state.price_description')"
    />
  </section>
</template>

<script lang="ts">
export default { name: "ExtQuickPricePanel" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { BaseType } from "@/assets/data";
import { usePoeninja } from "@/web/background/Prices";
import type { BuyKind } from "../../core/trade/buy-query";
import { localBaseName } from "../../adapters/ee2-data/known-uniques";
import { ExtButton, ExtEmptyState, ExtInput, ExtSlot } from "../components";
import { useExtI18n } from "../i18n";
import PriceTag from "../pricing/PriceTag.vue";
import BuyButton from "../trade/BuyButton.vue";
import {
  addPricePin,
  clearPricePins,
  findPriceable,
  pricePins,
  removePricePin,
} from "./price-pins";

/**
 * Preço rápido: digita o nome, vê o preço. Clicar guarda o item na lista, que continua à vista
 * durante o jogo; clicar num guardado abre a busca de preço completa.
 */
defineProps<{ active: boolean }>();
const emit = defineEmits<{
  (e: "check", event: MouseEvent, info: BaseType): void;
}>();
const { t } = useExtI18n();
const ninja = usePoeninja();
ninja.queuePricesFetch();

const query = ref("");
const found = computed(() => findPriceable(query.value));

const KIND: Partial<Record<BaseType["namespace"], BuyKind>> = {
  UNIQUE: "unique",
  GEM: "gem",
};
function rowOf(info: BaseType) {
  const kind: BuyKind =
    KIND[info.namespace] ?? (info.craftable ? "base" : "item");
  return {
    key: `${info.namespace}:${info.refName}`,
    info,
    kind,
    icon: info.icon?.startsWith("https://") ? info.icon : undefined,
    detail: [
      info.refName === info.name ? "" : info.refName,
      info.unique ? localBaseName(info.unique.base) : "",
    ]
      .filter(Boolean)
      .join(", "),
    // Ler a taxa refaz a conta quando os preços chegam.
    price: ninja.xchgRate.value
      ? ninja.findPriceByQuery({
          ns: info.namespace,
          name: info.refName,
          variant: info.unique?.base,
        })?.primaryValue
      : undefined,
  };
}
const foundRows = computed(() => found.value.map(rowOf));
const pins = computed(() =>
  pricePins.value.map((pin) => ({
    ...rowOf(pin.info),
    pin: { ns: pin.ns, ref: pin.ref },
  })),
);

function keep(info: BaseType) {
  addPricePin(info);
  query.value = "";
}
</script>

<style src="./floating.css"></style>
