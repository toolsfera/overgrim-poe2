<template>
  <AppButton
    class="ext-theme"
    small
    :variant="compact ? 'ghost' : 'default'"
    :icon-only="compact"
    icon="hideout"
    :loading="isThis"
    :disabled="Boolean(traveling && !isThis)"
    :label="label"
    :hint="t('next_upgrade.travel_title')"
    @click.stop="travel(id, token)"
  />
</template>

<script lang="ts">
export default { name: "ExtHideoutTravelButton" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { AppButton } from "../components";
import { useExtI18n } from "../i18n";
import { travel, traveling } from "./hideout-travel";

const props = defineProps<{
  id: string;
  token: string;
  /** Só o ícone, para caber na linha da tabela. */
  compact?: boolean;
}>();
const { t } = useExtI18n();
const isThis = computed(() => traveling.value === props.id);
const label = computed(() =>
  t(isThis.value ? "next_upgrade.traveling" : "next_upgrade.travel"),
);
</script>
