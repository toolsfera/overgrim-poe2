<template>
  <div class="ext-pieces ext-artpick" role="group" :aria-label="label">
    <button
      v-for="option in options"
      :key="option.id"
      type="button"
      class="ext-piece"
      :aria-pressed="option.id === modelValue"
      @click="emit('update:modelValue', option.id)"
    >
      <img class="ext-piece__art" :src="endgameArt(option.id)" alt="" />
      <span class="ext-artpick__name">
        {{ name(option.name) }}
        <small>{{ english(option.name) }}</small>
      </span>
      <span
        v-if="option.state"
        class="ext-piece__state"
        :data-tone="option.tone"
        >{{ option.state }}</span
      >
    </button>
  </div>
</template>

<script lang="ts">
export default { name: "ExtArtPicker" };
</script>

<script setup lang="ts">
import type { LocalizedText } from "../../core/waystone/types";
import { endgameArt, useNames } from "./use-endgame-data";

/** Escolher um chefe ou uma mecânica pelo emblema. */
defineProps<{
  modelValue: string;
  label: string;
  options: ReadonlyArray<{
    id: string;
    name: LocalizedText;
    state?: string;
    tone?: "good" | "warn" | "bad";
  }>;
}>();
const emit = defineEmits<{ (e: "update:modelValue", id: string): void }>();
const { name, english } = useNames();
</script>

<style scoped>
.ext-theme .ext-artpick {
  grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr));
}
.ext-artpick .ext-piece {
  font-size: 0.875rem;
}
.ext-artpick__name {
  color: var(--ext-ink);
}
.ext-piece[aria-pressed="true"] .ext-artpick__name {
  color: var(--ext-gold);
}
.ext-artpick small {
  display: block;
  min-height: 1.25em;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
</style>
