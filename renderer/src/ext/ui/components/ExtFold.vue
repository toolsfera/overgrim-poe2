<template>
  <details class="ext-fold">
    <summary>
      <ExtIcon v-if="icon" :name="icon" />
      <span>{{ label }}</span>
      <ExtIcon name="chevron-down" class="ext-chevron" />
    </summary>
    <div class="ext-fold__body"><slot /></div>
  </details>
</template>

<script setup lang="ts">
import type { IconName } from "../icons/icons";
import ExtIcon from "./ExtIcon.vue";
/** Parte que abre com um clique: `open` e `toggle` são os do próprio `<details>`. */
defineProps<{ label: string; icon?: IconName }>();
</script>
