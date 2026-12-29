<template>
  <section class="ext-gear">
    <p v-if="!hasGuide" class="ext-gear__muted">
      {{ t("build_checker.gear.no_guide") }}
    </p>
    <div ref="cols" class="ext-gear__cols">
      <GearList
        :pieces="pieces"
        :urgent="urgent"
        :selected="current?.row.slot"
        @pick="pick"
      />
      <GearDetail
        v-if="current"
        :key="current.row.slot"
        :piece="current"
        :has-guide="hasGuide"
      />
    </div>
  </section>
</template>

<script lang="ts">
import { ref } from "vue";
import type { EquipmentSlot } from "../../core/build-checker/types";

/** A peça aberta continua a mesma enquanto o app estiver aberto. */
const selected = ref<EquipmentSlot>();
export default { name: "ExtGearView" };
</script>

<script setup lang="ts">
import { computed, nextTick, useTemplateRef } from "vue";
import {
  urgentSlots,
  type GearRow,
} from "../../core/build-checker/gear-report";
import { itemIcon, uniqueIcon } from "../../adapters/ee2-data/crafting-text";
import {
  localBaseName,
  localUniqueName,
} from "../../adapters/ee2-data/known-uniques";
import { useExtI18n } from "../i18n";
import GearList from "./GearList.vue";
import GearDetail, { type GearPiece } from "./GearDetail.vue";

/** O equipamento contra o guia: a lista das peças de um lado, uma peça por vez do outro. */
const props = defineProps<{ rows: GearRow[]; hasGuide?: boolean }>();
const { t } = useExtI18n();

const urgent = computed(() => urgentSlots(props.rows));
/** As urgentes na frente, na ordem delas; as outras como vieram. */
const rows = computed(() => [
  ...[...urgent.value].flatMap((slot) =>
    props.rows.filter((row) => row.slot === slot),
  ),
  ...props.rows.filter((row) => !urgent.value.has(row.slot)),
]);
const pieces = computed(() =>
  rows.value.map((row): GearPiece => {
    const unique = row.item?.rarity === "unique";
    const ref = unique
      ? (row.item?.name ?? row.item?.baseType ?? "")
      : (row.current?.name ?? row.item?.baseType ?? "");
    const name = unique ? localUniqueName(ref) : localBaseName(ref);
    return {
      row,
      unique,
      slotName: t(`build_checker.slot.${row.slot}`),
      name: row.item ? name : t("build_checker.hints.empty_slot"),
      icon: unique ? uniqueIcon(ref) : itemIcon(ref),
    };
  }),
);
const current = computed(
  () =>
    pieces.value.find(({ row }) => row.slot === selected.value) ??
    pieces.value[0],
);

const cols = useTemplateRef("cols");
/** Com a ficha embaixo da lista, a escolha leva até ela; lado a lado, nada se mexe. */
async function pick(slot: EquipmentSlot) {
  selected.value = slot;
  await nextTick();
  const [list, sheet] = cols.value?.children ?? [];
  if (
    sheet &&
    sheet.getBoundingClientRect().top >= list.getBoundingClientRect().bottom
  )
    sheet.scrollIntoView({ block: "start" });
}
</script>

<style scoped>
.ext-gear {
  container-type: inline-size;
  overflow: hidden;
  border-radius: 0 0 var(--ext-radius) var(--ext-radius);
  background: var(--ext-report-surface);
}
.ext-gear__muted {
  margin: 0;
  padding: var(--ext-space-2);
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-gear__cols {
  display: grid;
}
</style>
