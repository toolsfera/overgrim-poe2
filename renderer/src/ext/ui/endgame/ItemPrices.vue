<template>
  <div class="ext-offers">
    <template v-for="(group, g) in groups" :key="g">
      <p v-if="group.note">
        <RichText v-if="typeof group.note === 'object'" :text="group.note" />
        <template v-else>{{ group.note }}</template>
      </p>
      <ExtOffer
        v-for="row in group.rows"
        :key="row.ref"
        :name="row.count ? `${row.count} × ${row.name}` : row.name"
        :note="[row.name === row.ref ? '' : row.ref]"
        :image="row.icon"
        icon="gem"
        :unique="kind === 'unique'"
      >
        <template #buy><PriceCell :item="row.ref" :kind="kind" /></template>
      </ExtOffer>
    </template>
  </div>
</template>

<script lang="ts">
export default { name: "ExtItemPrices" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import {
  itemIcon,
  localItemName,
  uniqueIcon,
} from "../../adapters/ee2-data/crafting-text";
import {
  priceByName,
  uniqueCatalog,
} from "../../adapters/ee2-data/known-uniques";
import type { LocalizedText } from "../../core/waystone/types";
import { ExtOffer } from "../components";
import RichText from "./RichText.vue";
import PriceCell from "../trade/PriceCell.vue";

/** Itens com arte, nome nos dois idiomas e, na ponta da linha, o preço e o carrinho. */
const props = withDefaults(
  defineProps<{
    lists: ReadonlyArray<{
      note?: string | LocalizedText;
      items: ReadonlyArray<string | { item: string; count: number }>;
    }>;
    kind?: "item" | "unique";
  }>(),
  { kind: "item" },
);

const uniqueNames = props.kind === "unique" ? uniqueCatalog().localName : null;
const groups = computed(() =>
  props.lists.map(({ note, items }) => {
    const rows = items.map((entry) => {
      const { item, count } =
        typeof entry === "string" ? { item: entry, count: 1 } : entry;
      return {
        ref: item,
        name: uniqueNames?.get(item) ?? localItemName(item),
        icon: uniqueNames ? uniqueIcon(item) : itemIcon(item),
        count: count > 1 ? count : 0,
      };
    });
    // Único: o mais caro primeiro. Item comum segue a ordem em que se usa.
    if (uniqueNames)
      rows.sort(
        (a, b) =>
          (priceByName("UNIQUE", b.ref) ?? -1) -
          (priceByName("UNIQUE", a.ref) ?? -1),
      );
    return { note, rows };
  }),
);
</script>
