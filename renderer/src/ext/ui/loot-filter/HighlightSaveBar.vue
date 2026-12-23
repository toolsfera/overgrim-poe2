<template>
  <footer class="lf-savebar" role="status">
    <span>{{ message }}</span>
    <ExtButton
      v-if="!autoSave"
      variant="primary"
      icon="save"
      :disabled="saveState.kind === 'saving'"
      @click="saveToGame()"
      :label="
        t(
          saveState.kind === 'saving'
            ? 'loot_filter.saving'
            : 'loot_filter.save',
        )
      "
    />
  </footer>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useExtI18n } from "../i18n";
import { autoSave, saveState, saveToGame } from "./loot-filter-store";
import { ExtButton } from "../components";

const { t } = useExtI18n();
const message = computed(() => {
  const { kind } = saveState.value;
  if (kind === "error" || kind === "blocked")
    return t("loot_filter.highlights.save_failed");
  if (autoSave.value) return t("loot_filter.highlights.autosave_help");
  if (kind === "saved") return t("loot_filter.highlights.saved_help");
  return t("loot_filter.highlights.save_help");
});
</script>

<style scoped>
.lf-savebar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2) var(--ext-space-3);
  position: sticky;
  bottom: 0;
  z-index: 2;
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-raised);
  box-shadow: 0 -0.5rem 1rem rgb(0 0 0 / 0.35);
  color: var(--ext-muted);
  font-size: 0.9em;
}
</style>
