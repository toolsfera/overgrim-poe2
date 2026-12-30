<template>
  <div class="lf-savebar" role="status">
    <span :data-state="saveState.kind"
      ><strong>{{ filterName.trim() }}.filter</strong> {{ message }}</span
    >
    <AppButton
      v-if="!autoSave"
      variant="cta"
      icon="save"
      :disabled="!nameOk"
      :loading="saveState.kind === 'saving'"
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
import { isValidFilterName } from "@ipc/ext/loot-filter";
import {
  autoSave,
  filterName,
  saveState,
  saveToGame,
} from "./loot-filter-store";
import { AppButton } from "../components";

const { t } = useExtI18n();
/** O arquivo no jogo: é a única coisa que precisa de um clique a cada mudança. */
const nameOk = computed(() => isValidFilterName(filterName.value.trim()));
const message = computed(() => {
  const { kind } = saveState.value;

  if (kind === "error" || kind === "blocked") {
    return t("loot_filter.highlights.save_failed");
  }

  if (saveState.value.kind === "saved") {
    return t("loot_filter.state_saved", [
      saveState.value.at.toLocaleTimeString([], { timeStyle: "short" }),
    ]);
  }

  return t(
    `loot_filter.highlights.${autoSave.value ? "autosave_help" : "save_help"}`,
  );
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
}
.lf-savebar strong {
  color: var(--ext-ink);
  font-weight: 600;
}
.lf-savebar :is([data-state="error"], [data-state="blocked"]) {
  color: var(--ext-verdict-skip);
}
.lf-savebar [data-state="saved"] strong {
  color: var(--ext-verdict-run);
}
</style>
