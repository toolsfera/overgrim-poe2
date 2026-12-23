<template>
  <button
    type="button"
    class="ext-theme ext-stats-toggle"
    :data-collapsed="collapsed"
    :aria-expanded="!collapsed"
    :title="t('stats_filter.hint')"
    @click="emit('toggle')"
  >
    <ExtIcon name="tune" />
    <span>{{ label }}</span>
    <ExtIcon
      :name="collapsed ? 'chevron-down' : 'chevron-up'"
      class="ext-stats-toggle__chevron"
    />
  </button>
</template>

<script lang="ts">
export default { name: "ExtStatsToggle" };
</script>

<script setup lang="ts">
import ExtIcon from "../components/ExtIcon.vue";
import { computed } from "vue";
import { useExtI18n } from "../i18n";

/**
 * Botão dos mods do Ctrl+D: diz quantos mods entram na busca do trade e, com a lista
 * recolhida, deixa claro que é ali que ela volta.
 */
const props = defineProps<{
  selected: number;
  total: number;
  collapsed: boolean;
}>();
const emit = defineEmits<{ (event: "toggle"): void }>();

const { t } = useExtI18n();
const label = computed(() => {
  const counts = [props.selected, props.total];
  if (props.collapsed) {
    return props.selected
      ? t("stats_filter.closed", counts)
      : t("stats_filter.none_closed");
  }
  return props.selected
    ? t("stats_filter.open", counts)
    : t("stats_filter.none_open");
});
</script>

<style scoped>
.ext-stats-toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-chip);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: transparent;
  color: var(--ext-ink);
  cursor: pointer;
}
.ext-stats-toggle:hover,
.ext-stats-toggle[data-collapsed="true"] {
  border-color: var(--ext-gold);
  color: var(--ext-gold);
}
.ext-stats-toggle > .ext-icon,
.ext-stats-toggle__chevron {
  color: var(--ext-muted);
  font-size: 0.8em;
}
</style>
