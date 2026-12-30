<template>
  <AppButton
    class="ext-theme"
    icon-only
    variant="ghost"
    :icon="compact ? 'expand' : 'compress'"
    :label="label"
    @click.stop="toggleCompact"
  />
</template>

<script lang="ts">
export default { name: "ExtCompactToggle" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { AppButton } from "../components";
import { useExtI18n } from "../i18n";
import { isCompact, toggleCompact } from "./compact-mode";

/** Troca entre a janela compacta e a completa, sem fechar o item. */
const { t } = useExtI18n();
const compact = computed(isCompact);
const label = computed(() =>
  t(compact.value ? "compact.expand" : "compact.shrink"),
);
</script>
