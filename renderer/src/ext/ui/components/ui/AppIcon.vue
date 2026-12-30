<template>
  <i
    class="ext-icon"
    :class="[
      { 'ext-icon--spin': spin || name === 'spinner' },
      !path && ['fas', `fa-${FONT_ICONS[name]}`],
    ]"
    :aria-hidden="$attrs['aria-label'] ? undefined : 'true'"
    ><svg
      v-if="path"
      viewBox="0 0 240 240"
      fill="currentColor"
      fill-rule="evenodd"
    >
      <path :d="path" /></svg
  ></i>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { FONT_ICONS, glyphPath, type IconName } from "../../icons/icons";
import { useAppearance } from "../../theme/use-skin";

/** Ícone do app: a cor e o tamanho são os do texto em volta. */
const props = defineProps<{ name: IconName; spin?: boolean }>();
const appearance = useAppearance();
const path = computed(() =>
  glyphPath(props.name, appearance.value.pieces.icons),
);
</script>
