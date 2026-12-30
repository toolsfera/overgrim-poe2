<template>
  <button
    type="button"
    class="ext-wave"
    :data-on="playing || undefined"
    :aria-label="label"
    :title="label"
    @click.stop="playAlertPreview(sound.id, sound.volume, type)"
  >
    <AppIcon name="play" />
    <!-- Só dos sons do Overgrim: os do jogo não vêm com o app. -->
    <svg
      v-if="customSounds"
      :viewBox="`0 0 ${BARS * STEP} ${HEIGHT}`"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect
        v-for="(bar, i) in shown"
        :key="i"
        :x="i * STEP"
        :y="(HEIGHT - bar) / 2"
        :width="STEP - 1"
        :height="bar"
        :data-past="i / BARS < progress || undefined"
      />
    </svg>
  </button>
</template>

<script lang="ts">
export default { name: "ExtSoundWave" };

const BARS = 40;
const STEP = 4;
const HEIGHT = 28;
</script>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { customSoundFile } from "../../core/loot-filter/custom-sounds";
import type { FilterSound } from "../../core/loot-filter/types";
import { AppIcon } from "../components";
import { customSounds } from "./loot-filter-store";
import { nowPlaying, playAlertPreview, soundPeaks } from "./sound-preview";

/** O desenho de um som: clicar toca, e a onda acende até onde já tocou. */
const props = defineProps<{
  sound: FilterSound;
  /** `$type` do bloco: no topo, o som depende do que caiu. */
  type?: string | null;
  label: string;
}>();

const file = computed(() => customSoundFile(props.sound.id, props.type));
const peaks = ref<number[]>([]);
watch(
  file,
  async (wanted) => {
    peaks.value = [];
    const bars = await soundPeaks(wanted);

    if (file.value === wanted) {
      peaks.value = bars;
    }
  },
  { immediate: true },
);
/** Antes de ler o arquivo, uma linha reta: o tamanho já é o final. */
const shown = computed(() =>
  Array.from({ length: BARS }, (_, i) =>
    Math.max(2, (peaks.value[i] ?? 0) * HEIGHT),
  ),
);
const playing = computed(() => nowPlaying.value?.file === file.value);
const progress = computed(() =>
  playing.value ? nowPlaying.value!.progress : 0,
);
</script>

<style scoped>
.ext-wave {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  min-height: 2.25rem;
  padding: var(--ext-space-1) var(--ext-space-2);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  color: var(--ext-muted);
  cursor: pointer;
}
.ext-wave:hover,
.ext-wave[data-on] {
  background: var(--ext-hover);
  color: var(--ext-gold);
}
.ext-wave svg {
  flex: 1;
  width: 8rem;
  min-width: 5rem;
  height: 1.75rem;
}
.ext-wave rect {
  fill: currentcolor;
  opacity: 0.55;
}
.ext-wave rect[data-past] {
  fill: var(--ext-glow);
  opacity: 1;
}
</style>
