<template>
  <span
    class="ext-alert-icon"
    role="img"
    :aria-label="`${t('alert')}: ${text}`"
    :data-tooltip-title="t('alert')"
    :title="text"
  >
    <AppIcon name="warning" />
  </span>
</template>

<script setup lang="ts">
import { useExtI18n } from "../../i18n";
import AppIcon from "../ui/AppIcon.vue";
/** Um cuidado a tomar numa linha: só o ícone, e o motivo ao passar o mouse. */
defineProps<{ text: string }>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-alert-icon {
  display: inline-grid;
  flex: none;
  place-items: center;
  min-width: 1.25rem;
  min-height: 1.25rem;
  color: var(--ext-verdict-caution);
  cursor: help;
}
</style>
