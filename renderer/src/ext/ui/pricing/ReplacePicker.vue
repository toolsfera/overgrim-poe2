<template>
  <div class="ext-replace" role="group" :aria-label="t('quality.replace.pick')">
    <button
      v-for="place in places"
      :key="place.slot"
      type="button"
      class="ext-replace__place"
      :aria-pressed="place.chosen"
      :title="place.hint"
      @click="emit('pick', place.slot)"
    >
      <img v-if="place.icon" :src="place.icon" alt="" />
      <span class="ext-replace__text">
        <small>{{ place.slotLabel }}</small>
        <span>{{ place.name }}</span>
      </span>
      <span v-if="place.badge" class="ext-replace__badge">{{
        t(`quality.replace.${place.badge}`)
      }}</span>
      <ul v-if="place.mods.length" class="ext-replace__mods">
        <li v-for="(mod, i) in place.mods" :key="i">{{ mod }}</li>
      </ul>
    </button>
  </div>
</template>

<script setup lang="ts">
import type { EquipmentSlot } from "../../core/build-checker/types";
import { useExtI18n } from "../i18n";
import type { ReplacePlace } from "./use-item-comparison";

/** Os dois lugares em que a peça cabe (anéis, armas de uma mão): qual sai e qual fica. */
defineProps<{ places: ReplacePlace[] }>();
const emit = defineEmits<{ (event: "pick", slot: EquipmentSlot): void }>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-replace {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: var(--ext-space-3);
}
.ext-replace__place {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-content: start;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-3);
  padding: var(--ext-space-3) var(--ext-space-4);
  border: 1px solid transparent;
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  text-align: start;
}
.ext-replace__place:hover {
  border-color: var(--ext-edge-on);
}
.ext-replace__place[aria-pressed="true"] {
  border-color: var(--ext-gold);
  background: var(--ext-panel-raised);
  color: var(--ext-ink);
}
.ext-replace__place img {
  width: 2.5rem;
  height: 2.5rem;
  object-fit: contain;
}
.ext-replace__text {
  display: grid;
  grid-column: 2;
  line-height: 1.3;
}
.ext-replace__text > * {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ext-replace__text small {
  color: var(--ext-muted);
}
.ext-replace__badge {
  color: var(--ext-gold);
}
.ext-replace__mods {
  grid-column: 1 / -1;
  color: var(--ext-muted);
  line-height: 1.35;
}
</style>
