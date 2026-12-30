<template>
  <table class="ext-table ext-bases__table">
    <thead>
      <tr>
        <th
          v-for="col in headers"
          :key="col.key"
          :class="{
            'ext-table__num': col.numeric,
          }"
          :data-extra="col.extra"
          :aria-sort="ariaSort(col.key)"
        >
          <button
            v-if="col.sortable"
            type="button"
            class="ext-bases__sort"
            :title="col.hint"
            @click="emit('sort', col.key)"
          >
            {{ col.label }}
            <span class="ext-bases__arrow" aria-hidden="true">{{
              arrow(col.key)
            }}</span>
          </button>
          <span v-else>{{ col.label }}</span>
        </th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="row in rows"
        :key="row.base.name"
        class="ext-table__pick"
        tabindex="0"
        :data-on="row.base.name === detailName"
        @click="emit('pick', row.base.name)"
        @keydown.enter.self="emit('pick', row.base.name)"
      >
        <th scope="row">
          <span class="ext-cell-name">
            <input
              v-if="selecting"
              type="checkbox"
              :checked="selected.has(row.base.name)"
              :aria-label="
                t('reference.bases.crafting.select', { name: row.label })
              "
              @change="emit('toggle', row.base.name)"
            />
            <img v-if="row.icon" :src="row.icon" alt="" loading="lazy" />
            <span>
              {{ row.label }}
              <span
                v-if="row.tag"
                class="ext-bases__tag"
                :class="`ext-bases__tag--${row.tag}`"
                >{{ t(`reference.bases.tag.${row.tag}`) }}</span
              >
              <span v-if="row.label !== row.base.name" class="ext-bases__en">
                {{ row.base.name }}
              </span>
              <span
                v-if="row.craftingPriority && showPriority"
                class="ext-bases__en"
              >
                {{ t(`reference.bases.crafting.${row.craftingPriority}`) }}
              </span>
            </span>
          </span>
        </th>
        <td class="ext-table__num">{{ row.base.level }}</td>
        <td class="ext-bases__req" data-extra>{{ row.requirements }}</td>
        <td
          v-for="(s, i) in columns"
          :key="s"
          class="ext-table__num"
          :data-extra="i >= MAIN_COLUMNS || undefined"
          :class="{ 'ext-bases__best': row.best.includes(s) }"
        >
          <template v-if="s === 'damage' && row.base.damage.length">
            <span
              v-for="d in row.base.damage"
              :key="d.kind"
              class="ext-bases__dmg"
              :class="`ext-bases__dmg--${d.kind}`"
              :title="t(`reference.bases.damage_kind.${d.kind}`)"
              >{{ d.min }}–{{ d.max }}</span
            >
          </template>
          <span
            v-else-if="row.fill[s]"
            class="ext-bases__bar"
            :style="{ '--fill': row.fill[s] }"
            >{{ row.values[s] }}</span
          >
          <template v-else>{{ row.values[s] }}</template>
        </td>
        <td
          v-if="hasDiff"
          class="ext-table__num"
          :class="{
            'ext-bases__up': row.diff > 0,
            'ext-bases__down': row.diff < 0,
          }"
        >
          {{ row.diffText }}
        </td>
        <td v-if="showImplicit" class="ext-bases__implicit">
          <span v-for="(line, i) in row.implicits" :key="i">
            {{ line.text }}
            <span v-if="!line.translated" class="ext-bases__en">{{
              t("crafting.mods.untranslated")
            }}</span>
          </span>
          <span v-if="!row.implicits.length" class="ext-bases__muted-cell"
            >–</span
          >
        </td>
        <td class="ext-bases__act">
          <BuyButton :item="row.base.name" kind="base" />
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script setup lang="ts">
import type { BaseSortKey, BaseStat } from "../../../core/reference/bases";
import { useExtI18n } from "../../i18n";
import BuyButton from "../../trade/BuyButton.vue";
import { MAIN_COLUMNS, type BaseHeader, type BaseRow } from "./use-base-rows";

const props = defineProps<{
  rows: BaseRow[];
  headers: BaseHeader[];
  columns: BaseStat[];
  hasDiff: boolean;
  showImplicit: boolean;
  sortKey: BaseSortKey;
  direction: "asc" | "desc";
  /** A linha cuja ficha está aberta. */
  detailName?: string;
  /** Com caixa de marcar em cada linha, para o filtro de loot. */
  selecting: boolean;
  selected: Set<string>;
  /** Diz a prioridade que a comunidade dá a cada base. */
  showPriority: boolean;
}>();
const emit = defineEmits<{
  sort: [key: string];
  pick: [name: string];
  toggle: [name: string];
}>();
const { t } = useExtI18n();

const arrow = (key: string) =>
  props.sortKey === key ? (props.direction === "asc" ? "▲" : "▼") : "";
const ariaSort = (key: string) =>
  props.sortKey === key
    ? props.direction === "asc"
      ? "ascending"
      : "descending"
    : undefined;
</script>

<style src="./base-tones.css" scoped></style>
<style scoped>
.ext-bases__tag {
  margin-left: var(--ext-space-2);
  padding: 0 var(--ext-space-2);
  border: 1px solid var(--ext-line);
  border-radius: 3px;
  font-size: 0.75rem;
  font-weight: normal;
  white-space: nowrap;
}
.ext-bases__tag--current,
.ext-bases__tag--better {
  border-color: var(--ext-gold);
  color: var(--ext-gold);
}
.ext-bases__sort {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.ext-bases__sort:hover,
.ext-bases__sort:focus-visible {
  color: var(--ext-gold);
}
.ext-bases__arrow {
  display: inline-block;
  width: 0.75rem;
  color: var(--ext-gold);
  font-size: 0.625rem;
}
.ext-bases__en {
  display: block;
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-bases__implicit .ext-bases__en {
  display: inline;
  margin-left: var(--ext-space-1);
}
.ext-bases__req {
  white-space: nowrap;
  color: var(--ext-muted);
}
.ext-bases__best {
  color: var(--ext-gold) !important;
}
.ext-bases__dmg + .ext-bases__dmg {
  margin-left: var(--ext-space-2);
}
.ext-bases__dmg--fire {
  color: var(--ext-damage-fire);
}
.ext-bases__dmg--cold {
  color: var(--ext-damage-cold);
}
.ext-bases__dmg--lightning {
  color: var(--ext-damage-lightning);
}
.ext-bases__dmg--chaos {
  color: var(--ext-damage-chaos);
}
.ext-bases__implicit span {
  display: block;
}
@container (max-width: 46rem) {
  .ext-bases__table [data-extra] {
    display: none;
  }
}
/* A barra diz o tamanho antes de ler o número. */
.ext-bases__bar {
  display: inline-block;
  min-width: 5.5rem;
  padding-bottom: var(--ext-space-1);
  background: linear-gradient(
      color-mix(in srgb, var(--ext-gold) 40%, transparent) 0 0
    )
    right bottom / calc(var(--fill) * 100%) 3px no-repeat;
}
.ext-bases__table .ext-bases__act {
  white-space: nowrap;
  text-align: right;
}
</style>
