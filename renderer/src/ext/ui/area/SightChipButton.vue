<template>
  <component
    :is="editable ? 'button' : 'span'"
    :type="editable ? 'button' : undefined"
    class="ext-sight"
    :data-state="chip.state"
    :title="chip.title"
    :aria-label="chip.title"
    :data-tick="
      editable ? undefined : JSON.stringify([chip.key, chip.state !== 'done'])
    "
    @click="editable && setMarked(chip.key, chip.state !== 'done')"
  >
    <span class="ext-sight__icon">
      <img
        :src="chip.icon"
        alt=""
        @error="useFallback($event, chip.fallback)"
      />
      <AppIcon
        :name="chip.state === 'done' ? 'check' : 'question'"
        v-if="chip.state !== 'open'"
      />
    </span>
    <span v-if="label" class="ext-sight__name">{{ label }}</span>
  </component>
</template>

<script setup lang="ts">
import AppIcon from "../components/ui/AppIcon.vue";
import { setMarked } from "../reference/campaign-live";
import { useFallback, type SightChip } from "./sight-chips";

/**
 * Um chefe, baú ou outro lugar da área; um clique marca ou desmarca. Com o overlay fechado o clique vem
 * da janelinha de botões (`data-tick`, leveling/XpGameButtons.vue).
 */
defineProps<{ chip: SightChip; label?: string; editable: boolean }>();
</script>

<style scoped>
.ext-sight {
  display: inline-flex;
  min-width: var(--ext-sight-icon, 1.75rem);
  align-items: center;
  gap: var(--ext-space-2);
  color: var(--ext-ink);
  font-size: var(--ext-text-sm);
}
button.ext-sight:hover .ext-sight__name {
  color: var(--ext-gold);
}
.ext-sight__icon {
  position: relative;
  flex: none;
}
.ext-sight__icon img {
  width: var(--ext-sight-icon, 1.75rem);
  height: var(--ext-sight-icon, 1.75rem);
}
.ext-sight__icon i {
  position: absolute;
  right: -0.25rem;
  bottom: -0.125rem;
  color: var(--ext-verdict-run);
  font-size: calc(var(--ext-sight-icon, 1.75rem) * 0.46);
  text-shadow:
    0 0 2px var(--ext-halo),
    0 0 3px var(--ext-halo);
}
.ext-sight[data-state="likely"] i {
  color: var(--ext-verdict-caution);
}
.ext-sight:not([data-state="open"]) img {
  filter: grayscale(1) brightness(0.65);
}
.ext-sight:not([data-state="open"]) .ext-sight__name {
  color: var(--ext-dim);
}
.ext-sight__name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
