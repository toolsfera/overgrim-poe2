<template>
  <AppDetailHeader
    :image="augment.icon"
    :title="augment.name"
    :note="augment.tags || undefined"
  >
    <template #actions><PriceCell :item="augment.id" /> </template>
  </AppDetailHeader>
  <section class="ext-part" data-tone="goal">
    <h4>{{ pieceName }}</h4>
    <AugmentLines :lines="augment.cells[group]" />
  </section>
  <section v-if="elsewhere.length" class="ext-part">
    <h4>{{ t("crafting.augments.others_title") }}</h4>
    <div v-for="g in elsewhere" :key="g" class="ext-aug__other">
      <strong>{{ t(`crafting.augments.group.${g}`) }}</strong>
      <AugmentLines :lines="augment.all[g]" />
    </div>
  </section>
</template>

<script setup lang="ts">
import type { AugmentGroupId } from "../../core/crafting/augments";
import { AppDetailHeader } from "../components";
import { useExtI18n } from "../i18n";
import PriceCell from "../trade/PriceCell.vue";
import AugmentLines from "./AugmentLines.vue";
import type { AugmentRow } from "./use-augments";

/** A ficha do item de encaixe: o que dá na peça escolhida e nas outras. */
defineProps<{
  augment: AugmentRow;
  /** A peça escolhida, já no idioma da tela. */
  pieceName: string;
  /** O grupo dela. */
  group: AugmentGroupId;
  /** Os outros grupos em que o item também entra. */
  elsewhere: AugmentGroupId[];
}>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-aug__other strong {
  display: block;
  color: var(--ext-gold);
  font-weight: normal;
}
</style>
