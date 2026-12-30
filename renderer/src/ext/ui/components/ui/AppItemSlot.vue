<template>
  <component
    :is="button ? 'button' : 'span'"
    :type="button ? 'button' : undefined"
    class="ext-slot"
    :class="{ 'ext-slot--on': active, 'ext-slot--danger': danger }"
    :style="size ? { '--ext-slot-size': size } : undefined"
    :title="button ? label : undefined"
    :aria-label="button ? label : undefined"
    :aria-pressed="button ? active : undefined"
  >
    <img v-if="image" class="ext-slot__img" :src="image" alt="" />
    <AppIcon :name="icon" v-else-if="icon" />
    <slot />
    <span v-if="mark !== undefined" class="ext-slot__mark">{{ mark }}</span>
  </component>
</template>

<script setup lang="ts">
import type { IconName } from "../../icons/icons";
import AppIcon from "./AppIcon.vue";
/** Encaixe quadrado de inventário com a arte de um item ou widget. */
withDefaults(
  defineProps<{
    image?: string;
    icon?: IconName;
    /** Número no canto (quantidade, cópia). */
    mark?: string | number;
    size?: string;
    button?: boolean;
    active?: boolean;
    danger?: boolean;
    label?: string;
  }>(),
  {
    image: undefined,
    icon: undefined,
    mark: undefined,
    size: undefined,
    label: undefined,
  },
);
</script>
