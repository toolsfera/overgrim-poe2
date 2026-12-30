<template>
  <span
    class="ext-badge"
    :class="tone !== 'muted' && `ext-badge--${tone}`"
    :title="hint"
  >
    <AppIcon :name="icon" v-if="icon" />
    <slot>{{ label }}</slot>
  </span>
</template>

<script setup lang="ts">
import type { IconName } from "../../icons/icons";
import AppIcon from "./AppIcon.vue";
/** Selo curto ao lado de um texto: contagem, prioridade, estado. */
withDefaults(
  defineProps<{
    label?: string;
    tone?: "muted" | "gold" | "good" | "warn" | "bad";
    icon?: IconName;
    hint?: string;
  }>(),
  { label: undefined, tone: "muted", icon: undefined, hint: undefined },
);
</script>
