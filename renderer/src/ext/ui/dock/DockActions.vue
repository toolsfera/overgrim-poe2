<template>
  <button
    v-if="sideCollapsed"
    type="button"
    class="ext-dock__action"
    :title="t('side_panel.reopen')"
    :aria-label="t('side_panel.reopen')"
    @click="sideCollapsed = false"
  >
    <AppIcon name="columns" />
  </button>
  <button
    v-if="canCloseOthers"
    type="button"
    class="ext-dock__action"
    :title="t('dock.close_others')"
    :aria-label="t('dock.close_others')"
    @click="emit('closeOthers')"
  >
    <AppIcon name="close" />
  </button>
  <button
    type="button"
    class="ext-dock__action"
    :title="t('dock.side')"
    :aria-label="t('dock.side')"
    @click="emit('switchSide')"
  >
    <AppIcon name="swap" />
  </button>
  <button
    type="button"
    class="ext-dock__action"
    :title="t('dock.undock')"
    :aria-label="t('dock.undock')"
    :disabled="activeDockId == null"
    @click="emit('undock')"
  >
    <AppIcon name="external" />
  </button>
</template>

<script setup lang="ts">
import AppIcon from "../components/ui/AppIcon.vue";
import { useExtI18n } from "../i18n";
import { activeDockId } from "./dock-store";
import { sideCollapsed } from "./side-store";

/** Os botões no fim da barra de abas: valem para o painel, não para a janela aberta. */
defineProps<{ canCloseOthers: boolean }>();
const emit = defineEmits<{
  (event: "closeOthers" | "switchSide" | "undock"): void;
}>();

const { t } = useExtI18n();
</script>

<style scoped>
.ext-dock__action {
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  margin-bottom: var(--ext-space-1);
  border-radius: var(--ext-radius);
  color: var(--ext-muted);
  font-size: 0.8rem;
}
.ext-dock__action:hover {
  background: var(--ext-panel-raised);
  color: var(--ext-gold);
}
</style>
