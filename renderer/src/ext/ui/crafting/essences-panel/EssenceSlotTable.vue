<template>
  <table class="ext-table ext-table--stack ext-ess__table">
    <colgroup>
      <col class="ext-ess__col-family" />
      <col v-for="grade in ESSENCE_GRADES" :key="grade" />
      <col class="ext-ess__col-grade" />
    </colgroup>
    <thead>
      <tr>
        <th>{{ t("crafting.essences.col_essence") }}</th>
        <th v-for="grade in ESSENCE_GRADES" :key="grade">
          {{ t(`crafting.essences.grade.${grade}`) }}
        </th>
        <th>{{ t("crafting.essences.side") }}</th>
      </tr>
    </thead>
    <tbody
      v-for="block in blocks"
      v-show="block.families.length"
      :key="block.key"
    >
      <tr v-if="block.title" class="ext-table__group">
        <th :colspan="ESSENCE_GRADES.length + 2">
          {{ block.title }}
          <span class="ext-ess__muted">{{ block.hint }}</span>
        </th>
      </tr>
      <tr v-for="f in block.families" :key="f.id" v-bind="rowAttrs(f)">
        <th scope="row">
          <span class="ext-cell-name">
            <img v-if="f.icon" :src="f.icon" alt="" loading="lazy" />
            {{ f.name }}
          </span>
        </th>
        <td v-if="f.special" :colspan="ESSENCE_GRADES.length">
          {{ here(f.rows[0]) }}
        </td>
        <template v-else>
          <td
            v-for="grade in ESSENCE_GRADES"
            :key="grade"
            :data-label="t(`crafting.essences.grade.${grade}`)"
          >
            {{ here(f.rows.find((row) => row.grade === grade)) || "–" }}
          </td>
        </template>
        <td class="ext-ess__grade" :data-label="t('crafting.essences.side')">
          {{ f.side && t(`crafting.essences.${f.side}`) }}
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { ESSENCE_GRADES } from "../../../core/crafting/essences";
import { useExtI18n } from "../../i18n";
import type {
  EssenceFamily,
  EssenceFamilyBlock,
  EssenceRow,
} from "./use-essences";

/** Com a peça escolhida: uma linha por família e uma coluna por versão. */
defineProps<{
  blocks: EssenceFamilyBlock[];
  /** Os atributos da linha escolhível (`useCatalog`). */
  rowAttrs: (family: EssenceFamily) => HTMLAttributes;
  here: (row?: EssenceRow) => string;
}>();
const { t } = useExtI18n();
</script>

<style src="./essences.css" scoped></style>
<style scoped>
.ext-ess__col-family {
  width: 14.5rem;
}
</style>
