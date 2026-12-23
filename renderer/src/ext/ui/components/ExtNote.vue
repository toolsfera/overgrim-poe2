<template>
  <p
    class="ext-note"
    :class="tone !== 'muted' && `ext-note--${tone}`"
    :role="tone === 'bad' ? 'alert' : undefined"
  >
    <slot>{{ text }}</slot>
  </p>
</template>

<script setup lang="ts">
/** Recado curto: explicação apagada, aviso ou erro. */
withDefaults(
  defineProps<{ text?: string; tone?: "muted" | "good" | "warn" | "bad" }>(),
  { text: undefined, tone: "muted" },
);
</script>
