<template>
  <table
    class="ext-table ext-table--top ext-table--stack ext-table--family ext-ess__table"
  >
    <colgroup>
      <col class="ext-ess__col-name" />
      <col class="ext-ess__col-grade" />
      <col v-for="g in groups" :key="g" />
      <col class="ext-ess__col-price" />
    </colgroup>
    <thead>
      <tr>
        <th>{{ t("crafting.essences.col_essence") }}</th>
        <th>{{ t("crafting.essences.col_grade") }}</th>
        <th v-for="g in groups" :key="g">
          <span class="ext-ess__group">{{
            t(`crafting.essences.group.${g}`)
          }}</span>
          <span class="ext-ess__group-hint">{{ groupHint(g) }}</span>
        </th>
        <th class="ext-table__num">{{ t("crafting.augments.col_price") }}</th>
      </tr>
    </thead>
    <tbody v-for="block in blocks" v-show="block.rows.length" :key="block.key">
      <tr v-if="block.title" class="ext-table__group">
        <th :colspan="3 + groups.length">
          {{ block.title }}
          <span class="ext-ess__muted">{{ block.hint }}</span>
        </th>
      </tr>
      <tr
        v-for="row in block.rows"
        :key="row.essence.id"
        :class="{ 'ext-table__family': row.first }"
      >
        <th v-if="row.first" :rowspan="row.span" scope="rowgroup">
          <div class="ext-ess__name">
            <img
              v-if="row.icon"
              :src="row.icon"
              alt=""
              class="ext-ess__icon"
              loading="lazy"
            />
            <span v-else class="ext-ess__icon" aria-hidden="true"></span>
            <span>{{ row.familyName }}</span>
          </div>
        </th>
        <td class="ext-ess__grade" data-lead>
          {{ row.special ? "" : t(`crafting.essences.grade.${row.grade}`) }}
        </td>
        <td
          v-for="g in groups"
          :key="g"
          :data-label="t(`crafting.essences.group.${g}`)"
        >
          <span
            v-if="!row.cells[g].lines.length"
            class="ext-ess__none"
            :title="t('crafting.essences.no_effect')"
            >—</span
          >
          <template v-else>
            <span
              v-for="(line, i) in row.cells[g].lines"
              :key="i"
              class="ext-ess__line"
            >
              <span v-if="!row.cells[g].wholeGroup" class="ext-ess__where"
                >{{ slotList(line.slots) }}:</span
              >
              {{ effectText(line.effects) }}
              <span v-if="line.effects[0].gen" class="ext-ess__gen">{{
                t(`crafting.essences.${line.effects[0].gen}`)
              }}</span>
            </span>
            <span v-if="row.cells[g].missing.length" class="ext-ess__line">
              <span class="ext-ess__where"
                >{{ slotList(row.cells[g].missing) }}:</span
              >
              <span
                class="ext-ess__none"
                :title="t('crafting.essences.no_effect')"
                >—</span
              >
            </span>
          </template>
        </td>
        <td class="ext-table__num">
          <PriceCell :item="row.essence.name" />
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script setup lang="ts">
import type { EssenceGuideGroup } from "../../../core/crafting/essences";
import { useExtI18n } from "../../i18n";
import PriceCell from "../../trade/PriceCell.vue";
import { useEssenceText } from "./use-essence-text";
import type { EssenceBlock } from "./use-essences";

/** Guia inteiro: uma linha por essência, uma coluna por grupo de peças. */
defineProps<{
  blocks: EssenceBlock[];
  groups: EssenceGuideGroup[];
  groupHint: (group: EssenceGuideGroup) => string;
}>();
const { t } = useExtI18n();
const { slotList, effectText } = useEssenceText();
</script>

<style src="./essences.css" scoped></style>
<style scoped>
.ext-ess__col-name {
  width: 11rem;
}
.ext-ess__col-price {
  width: 9rem;
}
.ext-ess__group {
  display: block;
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
}
.ext-ess__group-hint {
  display: block;
  font-size: 0.75rem;
}
.ext-ess__name {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-ess__icon {
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
  flex: none;
}
.ext-ess__line {
  display: block;
  color: var(--ext-ink);
}
.ext-ess__line + .ext-ess__line {
  margin-top: var(--ext-space-1);
}
.ext-ess__where {
  margin-right: var(--ext-space-1);
  color: var(--ext-gold);
}
.ext-ess__gen {
  color: var(--ext-muted);
  font-size: 0.75rem;
  white-space: nowrap;
}
.ext-ess__none {
  color: var(--ext-muted);
}
</style>
