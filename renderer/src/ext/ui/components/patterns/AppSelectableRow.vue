<template>
  <button
    type="button"
    role="option"
    class="ext-pick-row"
    :aria-selected="selected"
    :data-quiet="quiet || undefined"
    :title="hint"
  >
    <b v-if="rank !== undefined">{{ rank }}</b>
    <img v-if="image" :src="image" alt="" draggable="false" />
    <span>
      <strong>{{ name }}</strong>
      <small v-if="note" :data-tone="tone">{{ note }}</small>
    </span>
    <slot name="end" />
  </button>
</template>

<script setup lang="ts">
/** Uma opção da lista do `AppMasterDetail`: ordem, arte, nome e uma nota curta. */
withDefaults(
  defineProps<{
    name: string;
    note?: string;
    image?: string;
    /** A ordem em que se faz. */
    rank?: number;
    selected?: boolean;
    /** Já está bom ou não pesa: recua até o mouse passar. */
    quiet?: boolean;
    hint?: string;
    /** A cor da nota, quando ela é um veredito. */
    tone?: "good" | "warn" | "bad";
  }>(),
  {
    note: undefined,
    image: undefined,
    rank: undefined,
    hint: undefined,
    tone: undefined,
  },
);
</script>

<style scoped>
.ext-pick-row {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  width: 100%;
  min-height: 3.25rem;
  padding: var(--ext-pad-chip);
  border: 1px solid transparent;
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  line-height: 1.3;
  text-align: start;
}
.ext-pick-row b {
  flex: none;
  min-width: 1rem;
  color: var(--ext-muted);
  font: normal var(--ext-text-lg) var(--ext-font-display);
  text-align: center;
}
.ext-pick-row img {
  flex: none;
  width: 2.25rem;
  height: 2.25rem;
  object-fit: contain;
}
.ext-pick-row > span {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
.ext-pick-row strong {
  display: block;
  color: var(--ext-ink);
  font-size: var(--ext-text-md);
  font-weight: normal;
}
.ext-pick-row small {
  display: block;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-pick-row [data-tone="good"] {
  color: var(--ext-verdict-run);
}
.ext-pick-row [data-tone="warn"] {
  color: var(--ext-verdict-caution);
}
.ext-pick-row [data-tone="bad"] {
  color: var(--ext-verdict-skip);
}
.ext-pick-row:disabled {
  opacity: var(--ext-dim);
}
.ext-pick-row[data-quiet]:not(:hover, :focus-visible, [aria-selected="true"]) {
  opacity: var(--ext-dim);
}
.ext-pick-row:hover {
  border-color: var(--ext-edge-on);
}
.ext-pick-row[aria-selected="true"] {
  border-color: var(--ext-gold);
  background: var(--ext-selected);
}
</style>
