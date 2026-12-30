<template>
  <component :is="tag" class="ext-well">
    <component
      :is="tag === 'section' ? 'h3' : 'span'"
      v-if="title"
      class="ext-caption"
      >{{ title }}</component
    >
    <slot />
  </component>
</template>

<script setup lang="ts">
/** Compartimento rebaixado com o nome em cima, para agrupar itens da mesma família. */
withDefaults(
  defineProps<{ title: string; tag?: "div" | "section" | "label" }>(),
  { tag: "div" },
);
</script>
