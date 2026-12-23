<template>
  <span
    :class="`ext-theme ext-mark ext-mark--${level}`"
    :title="
      t(hit.fromUser ? 'waystone.mark_from_user' : 'waystone.mark_from_preset')
    "
  >
    {{ label }}
  </span>
</template>

<script lang="ts">
export default { name: "ExtWaystoneMark" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { DangerHit } from "../../core/waystone/types";
import { useExtI18n } from "../i18n";

/** Etiqueta de perigo do addon numa linha de mod do map-check do EE2. */
const props = defineProps<{ hit: DangerHit }>();
const { t } = useExtI18n();

const level = computed(() =>
  props.hit.decision === "deadly" ? "deadly" : String(props.hit.severity),
);
const label = computed(() =>
  props.hit.decision === "deadly"
    ? t("waystone.deadly")
    : t(`waystone.severity.${props.hit.severity}`),
);
</script>

<style scoped>
.ext-mark {
  flex: none;
  padding: 0 var(--ext-space-1);
  background: var(--ext-bg);
  border: 1px solid currentColor;
  border-radius: var(--ext-radius);
  font-family: var(--ext-font-display);
  font-size: 0.8125rem;
  line-height: 1.3;
}
.ext-mark--1 {
  color: var(--ext-severity-1);
}
.ext-mark--2 {
  color: var(--ext-severity-2);
}
.ext-mark--3,
.ext-mark--deadly {
  color: var(--ext-severity-3);
}
.ext-mark--deadly {
  background: var(--ext-severity-3);
  border-color: var(--ext-severity-3);
  color: var(--ext-bg);
}
</style>
