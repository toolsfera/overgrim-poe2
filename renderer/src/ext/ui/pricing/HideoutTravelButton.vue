<template>
  <button
    type="button"
    :class="compact ? 'ext-travel-icon' : 'ext-button ext-travel'"
    :disabled="traveling !== undefined"
    :title="t('next_upgrade.travel_title')"
    :aria-label="t('next_upgrade.travel')"
    @click.stop="travel(id, token)"
  >
    <ExtIcon
      :name="traveling === id ? 'spinner' : 'hideout'"
      :spin="traveling === id"
    />
    <span v-if="!compact">{{
      t(traveling === id ? "next_upgrade.traveling" : "next_upgrade.travel")
    }}</span>
  </button>
</template>

<script lang="ts">
export default { name: "ExtHideoutTravelButton" };
</script>

<script setup lang="ts">
import ExtIcon from "../components/ExtIcon.vue";
import { useExtI18n } from "../i18n";
import { travel, traveling } from "./hideout-travel";

defineProps<{
  id: string;
  token: string;
  /** Só o ícone, para caber na linha da tabela. */
  compact?: boolean;
}>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-travel {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}
.ext-travel-icon {
  padding: 0 0.5rem;
  color: #e2b768;
  line-height: 1;
}
.ext-travel-icon:hover:not(:disabled) {
  color: #fff;
}
.ext-travel-icon:disabled {
  opacity: 0.5;
}
</style>
