<template>
  <p v-if="logOn && !character" class="ext-bc__live">
    {{
      error
        ? t(`build_checker.live.errors.${error}`)
        : t("build_checker.live.waiting")
    }}
  </p>
  <p v-else-if="character" class="ext-bc__live">
    {{ t("build_checker.live.character", character) }}
  </p>
</template>

<script lang="ts">
export default { name: "ExtLiveCharacterNote" };
</script>

<script setup lang="ts">
import type { CurrentCharacter } from "@ipc/ext/current-character";
import { useExtI18n } from "../../i18n";
import { logOn } from "../../missing/game-log";

/** Sem build analisada, quem está no jogo (ou por que ainda não se sabe). */
defineProps<{
  character: CurrentCharacter | null;
  error: string | null;
}>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-bc__live {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
  margin: var(--ext-space-2) 0 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
</style>
