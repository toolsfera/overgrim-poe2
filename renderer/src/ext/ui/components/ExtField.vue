<template>
  <label class="ext-field">
    <span class="ext-field__label"
      >{{ label }}<unsaved-dot :dirty="dirty"
    /></span>
    <slot />
    <span v-if="hint" class="ext-field__hint">{{ hint }}</span>
  </label>
</template>

<script setup lang="ts">
/** Rótulo, controle (slot) e dica opcional, empilhados. */
defineProps<{
  label: string;
  hint?: string;
  /** Mostra o pontinho de "alterado e não salvo" no rótulo. */
  dirty?: boolean;
}>();
</script>

<style scoped>
.ext-field {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-1);
  max-width: 32rem;
}
.ext-field__label {
  color: var(--ext-ink);
}
.ext-field__hint {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
</style>
