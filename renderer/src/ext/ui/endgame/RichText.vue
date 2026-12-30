<template>
  <span class="ext-rich"
    ><template v-for="(part, i) in parts" :key="i"
      ><span
        v-if="part.kind === 'item'"
        class="ext-rich__item"
        :title="part.text"
        ><img v-if="itemIcon(part.text)" :src="itemIcon(part.text)" alt="" />{{
          localItemName(part.text)
        }}</span
      ><strong v-else-if="part.kind === 'strong'">{{ part.text }}</strong
      ><template v-else>{{ part.text }}</template></template
    ></span
  >
</template>

<script lang="ts">
export default { name: "ExtRichText" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { itemIcon, localItemName } from "../../adapters/ee2-data/crafting-text";
import { textParts } from "../../core/endgame/endgame";
import type { LocalizedText } from "../../core/waystone/types";
import { useNames } from "./use-endgame-data";

/** Texto dos dados com os itens pelo nome do jogo e o ícone, e os lugares em destaque. */
const props = defineProps<{ text: LocalizedText }>();
const { say } = useNames();
const parts = computed(() => textParts(say(props.text)));
</script>

<style scoped>
.ext-rich strong {
  color: var(--ext-ink);
  font-weight: 600;
}
/* O nome nunca se separa do ícone. */
.ext-rich__item {
  white-space: nowrap;
  color: var(--ext-gold);
}
.ext-rich__item img {
  display: inline-block;
  width: 1.5em;
  height: 1.5em;
  margin-inline-end: var(--ext-space-1);
  object-fit: contain;
  vertical-align: middle;
}
</style>
