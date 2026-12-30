<template>
  <AppDetailHeader :image="family.icon" :title="family.name" />
  <section class="ext-part" data-tone="goal">
    <h4>{{ slotList([essenceSlot]) }}</h4>
    <p v-if="family.special">{{ here(family.rows[0]) }}</p>
    <AppKeyValueList
      v-else
      :facts="
        family.rows.map((row) => ({
          label: t(`crafting.essences.grade.${row.grade}`),
          value: here(row),
        }))
      "
    />
  </section>
  <section class="ext-part">
    <h4>{{ t("crafting.essences.versions") }}</h4>
    <div
      v-for="row in family.full"
      :key="row.essence.id"
      class="ext-ess__version"
    >
      <header>
        <strong>{{
          row.special
            ? row.familyName
            : t(`crafting.essences.grade.${row.grade}`)
        }}</strong>
        <PriceCell :item="row.essence.name" />
      </header>
      <AppKeyValueList :facts="everywhere(row)" />
    </div>
  </section>
</template>

<script setup lang="ts">
import {
  ESSENCE_GUIDE_GROUP_IDS,
  type EssenceSlot,
} from "../../../core/crafting/essences";
import { AppDetailHeader, AppKeyValueList } from "../../components";
import { useExtI18n } from "../../i18n";
import PriceCell from "../../trade/PriceCell.vue";
import { useEssenceText } from "./use-essence-text";
import type { EssenceFamily, EssenceRow } from "./use-essences";

/** A ficha da família: o que dá na peça escolhida e cada versão em todas as peças. */
defineProps<{
  family: EssenceFamily;
  essenceSlot: EssenceSlot;
  here: (row?: EssenceRow) => string;
}>();
const { t } = useExtI18n();
const { slotList, effectText } = useEssenceText();

/** O que ela dá em cada peça, com as iguais juntas. */
const everywhere = (row: Pick<EssenceRow, "cells">) =>
  ESSENCE_GUIDE_GROUP_IDS.flatMap((group) =>
    row.cells[group].lines.map(({ slots, effects }) => ({
      label: row.cells[group].wholeGroup
        ? t(`crafting.essences.group.${group}`)
        : slotList(slots),
      value: effectText(effects),
    })),
  );
</script>

<style scoped>
.ext-ess__version {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-ess__version + .ext-ess__version {
  margin-top: var(--ext-space-2);
}
.ext-ess__version header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-3);
  padding: var(--ext-space-1) var(--ext-space-3);
  background: color-mix(in srgb, var(--ext-ink) 6%, transparent);
}
.ext-ess__version strong {
  color: var(--ext-ink);
  font-weight: normal;
}
.ext-ess__version .ext-facts {
  padding-inline: var(--ext-space-3);
}
</style>
