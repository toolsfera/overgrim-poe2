<template>
  <AppInsetGroup :title="t('build_checker.worn.title')">
    <div class="ext-bc__worn">
      <ul>
        <li v-for="piece in worn" :key="piece.item.slot">
          <span class="ext-bc__muted">{{
            t(`build_checker.slot.${piece.item.slot}`)
          }}</span>
          <span>{{ piece.label }}</span>
          <AppButton
            icon-only
            small
            variant="ghost"
            icon="undo"
            :label="t('build_checker.worn.undo')"
            @click="emit('undoWorn', piece.item.slot)"
          />
        </li>
        <li v-for="swap in swaps" :key="swap.at">
          <span class="ext-bc__muted">{{
            t("build_checker.gems.swapped_name")
          }}</span>
          <span>{{ swapText(swap) }}</span>
          <AppButton
            icon-only
            small
            variant="ghost"
            icon="undo"
            :label="t('build_checker.gems.swapped_undo')"
            @click="emit('undoSwap', swap.at)"
          />
        </li>
      </ul>
    </div>
  </AppInsetGroup>
</template>

<script lang="ts">
export default { name: "ExtWornChanges" };
</script>

<script setup lang="ts">
import { localGemName } from "../../../adapters/ee2-data/gem-text";
import type { DoneSwap } from "../../../core/build-checker/gem-swaps";
import type { EquipmentSlot } from "../../../core/build-checker/types";
import type { WornItem } from "../../../core/build-checker/worn-gear";
import { AppButton, AppInsetGroup } from "../../components";
import { useExtI18n } from "../../i18n";

/** O que a pessoa disse ter trocado no jogo (peças e reforços), com o desfazer de cada um. */
defineProps<{
  worn: readonly WornItem[];
  swaps: readonly DoneSwap[];
}>();
const emit = defineEmits<{
  (event: "undoWorn", slot: EquipmentSlot): void;
  (event: "undoSwap", position: number): void;
}>();
const { t } = useExtI18n();

const swapText = ({ take, put }: DoneSwap) =>
  [take, put?.name]
    .filter((name): name is string => !!name)
    .map((name) => localGemName(name))
    .join(" → ");
</script>

<style scoped>
.ext-bc__worn {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--ext-space-2);
}
.ext-bc__worn ul {
  display: grid;
  gap: var(--ext-space-1);
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-bc__worn li {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--ext-space-2);
}
</style>
<style scoped src="./checker-text.css"></style>
