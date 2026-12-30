<template>
  <button
    type="button"
    class="ext-theme ext-stats-toggle"
    :data-collapsed="collapsed"
    :data-has-selected="selected > 0 || undefined"
    :aria-expanded="!collapsed"
    :title="t('stats_filter.hint')"
    @click="emit('toggle')"
  >
    <AppIcon name="tune" />
    <span>{{ label }}</span>
    <AppIcon name="chevron-down" class="ext-chevron" />
  </button>
</template>

<script lang="ts">
export default { name: "ExtStatsToggle" };
</script>

<script setup lang="ts">
import AppIcon from "../components/ui/AppIcon.vue";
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
  gap: var(--ext-space-1);
  min-height: var(--ext-control-sm);
  padding: 0 var(--ext-space-2) 0 var(--ext-space-1);
  border: 1px solid transparent;
  border-radius: var(--ext-radius);
  background: transparent;
  color: var(--ext-muted);
  font-size: var(--ext-control-sm-text);
  cursor: pointer;
  transition:
    background-color 120ms,
    border-color 120ms,
    color 120ms;
}
.ext-stats-toggle[data-has-selected="true"] {
  color: var(--ext-ink);
}
.ext-stats-toggle[data-collapsed="true"] {
  padding-inline: var(--ext-control-sm-pad);
  border-color: var(--ext-line);
  background: var(--ext-well);
}
.ext-stats-toggle:hover {
  background: var(--ext-hover);
  color: var(--ext-gold);
}
.ext-stats-toggle > .ext-icon {
  color: var(--ext-muted);
  font-size: 0.8em;
}
.ext-stats-toggle[data-has-selected="true"] > .ext-icon:first-child {
  color: var(--ext-gold);
}
</style>
