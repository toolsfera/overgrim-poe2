<template>
  <ul class="ext-tips">
    <ExtStepRow
      v-for="tip in tips"
      :key="tip.id"
      :image="tip.item ? itemIcon(tip.item) : endgameArt(tip.art!)"
      :title="say(tip.name)"
      :note="own ? undefined : english(tip.name)"
    >
      <ul class="ext-tips__points">
        <li v-for="(point, i) in tip.points" :key="i">
          <RichText :text="point" />
        </li>
      </ul>
    </ExtStepRow>
  </ul>
</template>

<script lang="ts">
export default { name: "ExtTipRows" };
</script>

<script setup lang="ts">
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import type { EndgameTip } from "../../core/endgame/endgame";
import { ExtStepRow } from "../components";
import RichText from "./RichText.vue";
import { endgameArt, useNames } from "./use-endgame-data";

/** Dicas com figura; cada frase é um item de lista, para não virar colunas de texto solto. */
defineProps<{
  tips: readonly EndgameTip[];
  /** Títulos nossos, que o jogo não usa: sem o inglês ao lado. */
  own?: boolean;
}>();
const { say, english } = useNames();
</script>

<style scoped>
.ext-tips,
.ext-tips__points {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-tips {
  gap: var(--ext-space-4);
}
.ext-tips__points {
  gap: var(--ext-space-1);
  margin-top: var(--ext-space-1);
  padding-inline-start: 1.125rem;
  list-style: disc;
}
.ext-tips__points ::marker {
  color: var(--ext-gold);
}
</style>
