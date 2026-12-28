<template>
  <table class="ext-table ext-iprices">
    <tbody v-for="(group, g) in groups" :key="g">
      <tr v-if="group.note" class="ext-table__group">
        <th colspan="2">
          <RichText v-if="typeof group.note === 'object'" :text="group.note" />
          <template v-else>{{ group.note }}</template>
        </th>
      </tr>
      <tr v-for="row in group.rows" :key="row.ref">
        <th scope="row">
          <span class="ext-iprices__name">
            <ExtSlot size="2.25rem" :image="row.icon" icon="gem" />
            <span>
              {{ row.name }}
              <span v-if="row.count" class="ext-iprices__count">{{
                `× ${row.count}`
              }}</span>
              <small v-if="row.name !== row.ref">{{ row.ref }}</small>
            </span>
          </span>
        </th>
        <td class="ext-table__num">
          <PriceCell :item="row.ref" :kind="kind" />
        </td>
      </tr>
    </tbody>
  </table>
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
import { ExtSlot } from "../components";
import RichText from "./RichText.vue";
import PriceCell from "../trade/PriceCell.vue";

/** Itens com ícone, nome nos dois idiomas e o preço na última coluna. */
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

<style scoped>
.ext-iprices {
  margin-top: 0;
}
.ext-iprices__name {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  line-height: 1.3;
}
.ext-iprices small {
  display: block;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-iprices__count {
  color: var(--ext-gold);
}
</style>
