<template>
  <div class="lf-savebar" role="status">
    <span>{{ message }}</span>
    <ExtButton
      v-if="!autoSave"
      variant="cta"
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
  </div>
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
  flex: 1;
  gap: var(--ext-space-2) var(--ext-space-3);
  color: var(--ext-muted);
  font-size: 0.9em;
}
</style>
