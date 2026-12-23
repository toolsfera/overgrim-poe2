<template>
  <div v-if="sync" class="ext-sync" role="status">
    <p>
      {{
        sync.kind === "outdated"
          ? t("quality.sync.outdated", [sync.slotLabel])
          : t("quality.sync.new_piece", [sync.slotLabel])
      }}
    </p>
    <ExtButton
      v-if="sync.kind === 'new_piece'"
      small
      icon="refresh"
      :label="t('quality.sync.update')"
      @click="emit('update')"
    />
  </div>
</template>

<script setup lang="ts">
import { ExtButton } from "../components";
import { useExtI18n } from "../i18n";
import type { BuildSync } from "./use-item-comparison";

/** O que está no corpo não é o que a build carregada diz: avisa e deixa corrigir. */
defineProps<{ sync?: BuildSync }>();
const emit = defineEmits<{ (e: "update"): void }>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-sync {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-space-2);
  border: 1px solid
    color-mix(in srgb, var(--ext-verdict-caution) 55%, transparent);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-raised);
  color: var(--ext-ink);
  font-size: var(--ext-text-sm);
}
.ext-sync p {
  flex: 1;
}
</style>
