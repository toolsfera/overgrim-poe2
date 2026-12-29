<template>
  <div v-if="id === 'icons'" class="ext-psample__line ext-psample__icons">
    <AppIcon v-for="name in ICONS" :key="name" :name="name" />
  </div>
  <div v-else-if="id === 'button'" class="ext-psample__line">
    <AppButton
      variant="cta"
      icon="search"
      :label="t('settings.pieces.sample_button')"
    />
    <AppButton icon="list" :label="t('settings.pieces.sample_other')" />
  </div>
  <table v-else-if="id === 'rows'" class="ext-table">
    <tbody>
      <tr v-for="n in 4" :key="n">
        <td>{{ t("settings.pieces.sample_item") }} {{ n }}</td>
        <td class="ext-table__num">{{ n * 4 }}</td>
      </tr>
    </tbody>
  </table>
  <div v-else-if="id === 'corners'" class="ext-psample__line">
    <AppButton icon="list" :label="t('settings.pieces.sample_other')" />
    <AppInput type="search" :placeholder="t('settings.pieces.sample_button')" />
    <AppItemSlot :image="itemIcon(BASES[0])" icon="armour" size="3rem" />
  </div>
  <div v-else-if="id === 'gear'" class="ext-gear">
    <GearList
      :pieces="gear"
      :urgent="URGENT"
      :selected="picked"
      @pick="picked = $event"
    />
  </div>
  <AppWindowBanner
    v-else-if="id === 'banner'"
    art="bases"
    :title="t('reference.bases.name')"
    :intro="t('reference.bases.intro')"
  />
  <div v-else-if="id === 'gap'" class="ext-psample__boxes">
    <div v-for="n in 2" :key="n">
      <span>{{ t("settings.pieces.sample_item") }} {{ n }}</span>
      <AppButton icon="list" :label="t('settings.pieces.sample_other')" />
    </div>
  </div>
  <div v-else-if="id === 'frame'" class="ext-psample__line">
    <AppItemSlot
      v-for="base in BASES"
      :key="base"
      :image="itemIcon(base)"
      icon="armour"
      size="4rem"
    />
  </div>
  <div v-else class="ext-psample__title">
    <h3>{{ t("settings.pieces.sample_button") }}</h3>
    <p>{{ t("reference.bases.intro") }}</p>
  </div>
</template>

<script lang="ts">
export default { name: "ExtPieceSample" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { PieceId } from "@ipc/ext/pieces";
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import { localBaseName } from "../../adapters/ee2-data/known-uniques";
import type { GearState } from "../../core/build-checker/gear-report";
import type { EquipmentSlot } from "../../core/build-checker/types";
import type { GearPiece } from "../build-checker/GearDetail.vue";
import GearList from "../build-checker/GearList.vue";
import {
  AppWindowBanner,
  AppButton,
  AppIcon,
  AppInput,
  AppItemSlot,
} from "../components";
import { useExtI18n } from "../i18n";
import type { IconName } from "../icons/icons";

/** O exemplo de cada peça visual, com os componentes de verdade do app. */
defineProps<{ id: PieceId }>();
const { t } = useExtI18n();

const ICONS: IconName[] = [
  "check",
  "close",
  "filter",
  "star",
  "life",
  "fire",
  "cold",
  "lightning",
  "map",
  "craft",
];
const BASES = ["Corsair Coat", "Warlord Cuirass", "Feathered Raiment"];

const GEAR: Array<[EquipmentSlot, string, GearState]> = [
  ["body", "Corsair Coat", "replace"],
  ["ring1", "Sapphire Ring", "improve"],
  ["amulet", "Amber Amulet", "good"],
];
const URGENT = new Set<EquipmentSlot>(["body"]);
const picked = ref<EquipmentSlot>("body");
const gear = computed(() =>
  GEAR.map(([slot, base, state]): GearPiece => ({
    row: {
      slot,
      gear: state,
      wanted: [],
      matched: 0,
      better: [],
      state: "best",
      otherProfile: false,
    },
    slotName: t(`build_checker.slot.${slot}`),
    name: localBaseName(base),
    icon: itemIcon(base),
    unique: false,
  })),
);
</script>

<style scoped>
.ext-psample__line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-3);
}
.ext-psample__icons {
  gap: var(--ext-space-4);
  font-size: 1.25rem;
}
.ext-psample__boxes {
  display: grid;
  gap: var(--ext-space-3);
}
.ext-psample__boxes > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-psample__title h3 {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-title) var(--ext-font-display);
}
.ext-psample__title p {
  margin: var(--ext-space-1) 0 0;
  color: var(--ext-muted);
}
</style>
