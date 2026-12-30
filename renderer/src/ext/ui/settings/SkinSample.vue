<template>
  <div class="ext-sample" v-bind="attributes" :style="vars">
    <div class="ext-theme ext-sample__box">
      <slot />
    </div>
  </div>
</template>

<script lang="ts">
export default { name: "ExtSkinSample" };
</script>

<script setup lang="ts">
import { computed, provide } from "vue";
import type { AppearanceSettings } from "@ipc/ext/addon-settings";
import { PIECE_IDS } from "@ipc/ext/pieces";
import { getSkin, skinCssVars } from "../../core/skins/skins";
import { SAMPLE_KEY } from "../theme/use-skin";

/**
 * Um pedaço de tela com a aparência que se passar, sem mexer no resto do app. As opções e as cores são
 * as mesmas que use-skin.ts põe no `<html>`.
 */
const props = defineProps<{ appearance: AppearanceSettings }>();

const vars = computed(() => ({
  ...skinCssVars(getSkin(props.appearance.skin)),
  "--ext-texture-opacity": `${props.appearance.textureOpacity}%`,
  "--ext-fade": `${props.appearance.fadeMs}ms`,
}));
const attributes = computed(() => ({
  "data-ext-mode": getSkin(props.appearance.skin).mode ?? "dark",
  ...Object.fromEntries(
    PIECE_IDS.map((id) => [`data-ext-${id}`, props.appearance.pieces[id]]),
  ),
}));
provide(
  SAMPLE_KEY,
  computed(() => props.appearance),
);
</script>

<style scoped>
.ext-sample__box {
  container-type: inline-size;
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
}
</style>
