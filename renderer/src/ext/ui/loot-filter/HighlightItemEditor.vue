<template>
  <li class="lf-item-look">
    <p>
      <span>{{ t("loot_filter.look.only", { name }) }}</span>
      <AppButton
        v-if="changed"
        small
        variant="ghost"
        icon="undo"
        :label="t('loot_filter.look.back_to_list')"
        @click="emit('edit', 'reset')"
      />
    </p>
    <VisualEditor
      :visuals="visuals"
      @change="emit('edit', { set: $event })"
      @clear="emit('edit', { clear: $event })"
    />
  </li>
</template>

<script setup lang="ts">
import type { FilterVisuals } from "../../core/loot-filter/types";
import { AppButton } from "../components";
import { useExtI18n } from "../i18n";
import type { VisualEdit } from "./loot-filter-store";
import VisualEditor from "./VisualEditor.vue";

/** Editor de um item só, na largura toda da grade, logo abaixo dele. */
defineProps<{ name: string; visuals: FilterVisuals; changed: boolean }>();
const emit = defineEmits<{ (event: "edit", edit: VisualEdit): void }>();
const { t } = useExtI18n();
</script>

<style scoped>
.lf-item-look {
  grid-column: 1 / -1;
}
.lf-item-look p {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  margin: 0;
  color: var(--ext-gold);
}
</style>
