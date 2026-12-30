<template>
  <table
    class="ext-table ext-table--stack ext-aug__table"
    :class="{ 'ext-table--top': !slot }"
  >
    <colgroup>
      <col class="ext-aug__col-name" />
      <col v-for="g in groups" :key="g" />
      <col v-if="slot" />
      <col class="ext-aug__col-price" />
    </colgroup>
    <thead>
      <tr>
        <th :aria-sort="sortedAs('name')">
          <AppSortHeader
            :sort="sort"
            k="name"
            :label="t('crafting.augments.col_name')"
            @sort="emit('sort', $event)"
          />
        </th>
        <template v-if="slot">
          <th>{{ slotName(slot) }}</th>
          <th :title="t('crafting.augments.bonded_hint')">
            {{ t("crafting.augments.bonded_col") }}
          </th>
        </template>
        <th v-for="g in slot ? [] : groups" :key="g">
          <span class="ext-aug__group">{{
            t(`crafting.augments.group.${g}`)
          }}</span>
          <span class="ext-aug__group-hint">{{
            t(`crafting.augments.group_hint.${g}`)
          }}</span>
        </th>
        <th class="ext-table__num" :aria-sort="sortedAs('price')">
          <AppSortHeader
            :sort="sort"
            k="price"
            :label="t('crafting.augments.col_price')"
            @sort="emit('sort', $event)"
          />
        </th>
      </tr>
    </thead>
    <tbody v-for="section in sections" :key="section.id">
      <tr v-if="section.title" class="ext-table__group">
        <th :colspan="slot ? 4 : 2 + groups.length">
          {{ section.title }}
          <span v-if="section.hint" class="ext-aug__muted">{{
            section.hint
          }}</span>
        </th>
      </tr>
      <tr
        v-for="row in section.rows"
        :key="row.id"
        v-bind="slot ? rowAttrs(row) : {}"
      >
        <th scope="row">
          <div class="ext-cell-name">
            <img v-if="row.icon" :src="row.icon" alt="" loading="lazy" />
            <span>
              {{ row.name }}
              <small v-if="row.tags">{{ row.tags }}</small>
            </span>
          </div>
        </th>
        <template v-if="slot">
          <td :data-label="slotName(slot)">
            <AugmentLines :lines="row.cells[groups[0]]" only="lines" />
          </td>
          <td
            class="ext-aug__muted"
            :data-label="t('crafting.augments.bonded_col')"
          >
            <AugmentLines :lines="row.cells[groups[0]]" only="bonded" />
          </td>
        </template>
        <template v-else>
          <td
            v-for="g in groups"
            :key="g"
            :data-label="t(`crafting.augments.group.${g}`)"
          >
            <AugmentLines :lines="row.cells[g]" />
          </td>
        </template>
        <td class="ext-table__num">
          <PriceCell :item="row.id" />
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import type { AugmentGroupId } from "../../core/crafting/augments";
import { AppSortHeader } from "../components";
import type { SortState } from "../composables/sort";
import { useExtI18n } from "../i18n";
import PriceCell from "../trade/PriceCell.vue";
import AugmentLines from "./AugmentLines.vue";
import type {
  AugmentAriaSort,
  AugmentRow,
  AugmentSection,
  AugmentSortKey,
} from "./use-augments";

/** Guia em tabela: todos os grupos de peças, ou só a peça escolhida e o bônus de vínculo. */
defineProps<{
  sections: AugmentSection[];
  groups: AugmentGroupId[];
  /** Vazio: nenhuma peça escolhida. */
  slot: string;
  slotName: (slot: string) => string;
  sort: SortState<AugmentSortKey | "">;
  /** O `aria-sort` da coluna. Não pode se chamar `ariaSort`: `aria-*` no template é atributo, não prop. */
  sortedAs: AugmentAriaSort;
  /** Os atributos da linha escolhível (`useCatalog`). */
  rowAttrs: (row: AugmentRow) => HTMLAttributes;
}>();
const emit = defineEmits<{ sort: [key: AugmentSortKey] }>();
const { t } = useExtI18n();
</script>

<style src="./augments.css" scoped></style>
<style scoped>
.ext-aug__table {
  table-layout: fixed;
  font-size: 0.8125rem;
}
.ext-aug__col-name {
  width: 14rem;
}
.ext-aug__col-price {
  width: 8.5rem;
}
.ext-aug__group {
  display: block;
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
}
.ext-aug__group-hint {
  display: block;
  font-size: 0.75rem;
}
</style>
