<template>
  <table class="ext-table ext-gems__table">
    <thead>
      <tr>
        <th :aria-sort="sortedAs('name')">
          <AppSortHeader
            :sort="sort"
            k="name"
            :label="t('reference.gems.gem')"
            @sort="emit('sort', $event)"
          />
        </th>
        <th :aria-sort="sortedAs('tier')" :title="t('reference.gems.cut_hint')">
          <AppSortHeader
            :sort="sort"
            k="tier"
            :label="t('reference.gems.tier')"
            @sort="emit('sort', $event)"
          />
        </th>
        <th>{{ t("reference.gems.kind") }}</th>
        <th class="ext-table__num">
          {{ t("crafting.augments.col_price") }}
        </th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="row in rows" :key="row.gem.name" v-bind="rowAttrs(row)">
        <th scope="row">
          <span class="ext-cell-name">
            <img
              v-if="row.icon"
              :src="row.icon"
              alt=""
              :data-generic="row.genericIcon || undefined"
              :title="
                row.genericIcon ? t('reference.gems.generic_icon') : undefined
              "
              loading="lazy"
            />
            <span>
              <span
                class="ext-gems__label"
                :data-attr="row.attribute ?? undefined"
                >{{ row.label }}</span
              >
              <small v-if="row.label !== row.gem.name">{{
                row.gem.name
              }}</small>
            </span>
          </span>
        </th>
        <td>
          <template v-if="row.gem.tier">
            {{ t("reference.gems.cut_level", [row.gem.tier]) }}
            <small>{{ row.groups }}</small>
          </template>
          <small v-else-if="row.cutAs">{{
            t("reference.gems.cut_as", [row.cutAs])
          }}</small>
          <template v-else>–</template>
        </td>
        <td>
          {{ row.kind }}
          <small v-if="row.tags">{{ row.tags }}</small>
        </td>
        <td class="ext-table__num">
          <PriceCell :item="row.gem.name" kind="gem" quiet />
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { AppSortHeader } from "../components";
import type { SortState } from "../composables/sort";
import { useExtI18n } from "../i18n";
import PriceCell from "../trade/PriceCell.vue";
import type { GemAriaSort, GemRow, GemSortKey } from "./use-gems";

defineProps<{
  rows: GemRow[];
  sort: SortState<GemSortKey | "">;
  /** O `aria-sort` da coluna. Não pode se chamar `ariaSort`: `aria-*` no template é atributo, não prop. */
  sortedAs: GemAriaSort;
  /** Os atributos da linha escolhível (`useCatalog`). */
  rowAttrs: (row: GemRow) => HTMLAttributes;
}>();
const emit = defineEmits<{ sort: [key: GemSortKey] }>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-gems__table small {
  display: block;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
/* Sem ícone próprio: a gema bruta, apagada para não passar pelo ícone da gema. */
.ext-gems img[data-generic] {
  opacity: 0.55;
  filter: grayscale(0.4);
}
.ext-gems__label[data-attr="str"] {
  color: var(--ext-attr-str);
}
.ext-gems__label[data-attr="dex"] {
  color: var(--ext-attr-dex);
}
.ext-gems__label[data-attr="int"] {
  color: var(--ext-attr-int);
}
</style>
