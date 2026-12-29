<template>
  <details class="ext-fold">
    <summary>
      <AppIcon v-if="icon" :name="icon" />
      <span>{{ label }}</span>
      <AppIcon name="chevron-down" class="ext-chevron" />
    </summary>
    <div class="ext-fold__body"><slot /></div>
  </details>
</template>

<script setup lang="ts">
import type { IconName } from "../../icons/icons";
import AppIcon from "./AppIcon.vue";
/** Parte que abre com um clique: `open` e `toggle` são os do próprio `<details>`. */
defineProps<{ label: string; icon?: IconName }>();
</script>
