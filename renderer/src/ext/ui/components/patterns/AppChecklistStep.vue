<template>
  <li class="ext-step" :data-done="done || undefined">
    <img v-if="image" :src="image" alt="" />
    <div class="ext-step__text">
      <strong>{{ title }}</strong>
      <small v-if="note">{{ note }}</small>
      <slot />
    </div>
    <div v-if="$slots.side" class="ext-step__side"><slot name="side" /></div>
    <slot name="end" />
  </li>
</template>

<script setup lang="ts">
/** Uma linha dentro de uma `AppTopicBand`: arte, o que fazer, o que se ganha (`side`) e a marca (`end`). */
withDefaults(
  defineProps<{
    title: string;
    note?: string;
    image?: string;
    /** Já foi: recua até o mouse passar. */
    done?: boolean;
  }>(),
  { note: undefined, image: undefined },
);
</script>

<style scoped>
.ext-step {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-4);
  min-width: 0;
  padding-block: var(--ext-space-1);
}
.ext-step[data-done]:not(:hover, :focus-within) {
  opacity: var(--ext-dim);
}
.ext-step > img {
  flex: none;
  align-self: start;
  width: 2.75rem;
  height: 2.75rem;
  object-fit: contain;
}
.ext-step__text {
  flex: 1;
  min-width: 0;
  color: var(--ext-muted);
  line-height: 1.55;
}
.ext-step__text > strong {
  color: var(--ext-ink);
  font-size: var(--ext-text-lg);
  font-weight: 600;
}
.ext-step__text > small {
  margin-inline-start: var(--ext-space-2);
  font-size: var(--ext-text-sm);
}
.ext-step__text :deep(p) {
  max-width: 84rem;
  margin: 0;
}
.ext-step__side {
  display: grid;
  flex: 0 0 13rem;
  gap: var(--ext-space-1);
  line-height: 1.4;
}
/* Estreito, o que se ganha vai para baixo do texto, alinhado com ele. */
@container (max-width: 42rem) {
  .ext-step {
    flex-wrap: wrap;
  }
  .ext-step__side {
    flex: 1 0 100%;
    order: 1;
  }
  .ext-step > img ~ .ext-step__side {
    --step-art: 2.75rem;
    padding-inline-start: calc(var(--step-art) + var(--ext-space-4));
  }
}
</style>
