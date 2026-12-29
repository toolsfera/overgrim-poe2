<template>
  <div v-if="visible.length" class="ext-build-tips">
    <ul :class="{ 'ext-build-tips__rows--three': visible.length >= 3 }">
      <li v-for="note in visible" :key="note">
        <AppIcon name="tip" aria-hidden="true" />
        <AppCallout :text="note" />
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { AppIcon, AppCallout } from "../components";

const props = defineProps<{ notes: readonly string[] }>();
const visible = computed(() => props.notes.filter(Boolean));
</script>

<style scoped>
.ext-build-tips {
  container-type: inline-size;
  padding-top: var(--ext-space-3);
}
.ext-build-tips ul {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--ext-space-2) var(--ext-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-build-tips li {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  text-align: start;
}
.ext-build-tips li > .ext-icon {
  flex: none;
  color: var(--ext-gold);
}
@container (max-width: 30rem) {
  .ext-build-tips ul {
    grid-template-columns: minmax(0, 1fr);
  }
}
@container (min-width: 54rem) {
  .ext-build-tips ul.ext-build-tips__rows--three {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
