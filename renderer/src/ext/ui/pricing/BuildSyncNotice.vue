<template>
  <div v-if="sync" class="ext-sync" role="status">
    <AppIcon name="warning" class="ext-sync__icon" />
    <p>
      {{
        sync.kind === "outdated"
          ? t("quality.sync.outdated", [sync.slotLabel])
          : t("quality.sync.new_piece", [sync.slotLabel])
      }}
    </p>
    <AppButton
      v-if="sync.kind === 'new_piece'"
      small
      icon="refresh"
      :label="t('quality.sync.update')"
      @click="emit('update')"
    />
  </div>
</template>

<script setup lang="ts">
import { AppButton, AppIcon } from "../components";
import { useExtI18n } from "../i18n";
import type { BuildSync } from "./use-item-comparison";

/** O que está no corpo não é o que a build carregada diz: avisa e deixa corrigir. */
defineProps<{ sync?: BuildSync }>();
const emit = defineEmits<{ (event: "update"): void }>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-sync {
  --tone: var(--ext-verdict-caution);
  display: flex;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-3);
  padding: var(--ext-pad-row);
  border: 1px solid color-mix(in srgb, var(--tone) 50%, transparent);
  border-radius: var(--ext-radius);
  background: color-mix(
    in srgb,
    oklch(from var(--tone) var(--ext-tint)) 8%,
    var(--ext-well)
  );
  color: var(--ext-ink);
  font-size: var(--ext-text-sm);
}
.ext-sync__icon {
  flex: none;
  color: var(--tone);
}
.ext-sync p {
  flex: 1;
}
</style>
