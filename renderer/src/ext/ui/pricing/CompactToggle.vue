<template>
  <button
    type="button"
    class="ext-compact-toggle"
    :title="label"
    :aria-label="label"
    @click.stop="toggleCompact"
  >
    <ExtIcon :name="compact ? 'expand' : 'compress'" />
  </button>
</template>

<script lang="ts">
export default { name: "ExtCompactToggle" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import ExtIcon from "../components/ExtIcon.vue";
import { useExtI18n } from "../i18n";
import { isCompact, toggleCompact } from "./compact-mode";

/** Troca entre a janela compacta e a completa, sem fechar o item. */
const { t } = useExtI18n();
const compact = computed(isCompact);
const label = computed(() =>
  t(compact.value ? "compact.expand" : "compact.shrink"),
);
</script>

<style scoped>
.ext-compact-toggle {
  display: grid;
  flex: none;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: var(--ext-radius);
  color: var(--ext-muted);
}
.ext-compact-toggle:hover {
  background: var(--ext-panel-raised);
  color: var(--ext-ink);
}
.ext-compact-toggle:focus-visible {
  outline: 2px solid var(--ext-gold);
  outline-offset: -2px;
}
</style>
