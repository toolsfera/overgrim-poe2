<template>
  <ul class="ext-tips">
    <li v-for="tip in tips" :key="tip.id">
      <img :src="tip.item ? itemIcon(tip.item) : endgameArt(tip.art!)" alt="" />
      <div>
        <h3>{{ say(tip.name) }}</h3>
        <small>{{ english(tip.name) }}</small>
        <p v-for="(point, i) in tip.points" :key="i">
          <RichText :text="point" />
        </p>
      </div>
    </li>
    <li class="ext-tips__once">
      <img :src="endgameArt('powerful')" alt="" />
      <div>
        <h3>{{ t("endgame.one_try") }}</h3>
        <p>{{ t("endgame.one_try_hint") }}</p>
        <ul>
          <li v-for="map in oneTry" :key="map.en">
            {{ name(map) }} <small>{{ english(map) }}</small>
          </li>
        </ul>
      </div>
    </li>
  </ul>
</template>

<script lang="ts">
export default { name: "ExtEndgameTips" };
</script>

<script setup lang="ts">
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import type { EndgameTip } from "../../core/endgame/endgame";
import type { LocalizedText } from "../../core/waystone/types";
import { useExtI18n } from "../i18n";
import RichText from "./RichText.vue";
import { endgameArt, useNames } from "./use-endgame-data";

/** Como tirar mais dos mapas, um assunto por cartão. */
defineProps<{
  tips: readonly EndgameTip[];
  oneTry: readonly LocalizedText[];
}>();
const { t } = useExtI18n();
const { say, name, english } = useNames();
</script>

<style scoped>
.ext-tips {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 28rem), 1fr));
  gap: var(--ext-space-3);
}
.ext-tips,
.ext-tips ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-tips > li {
  display: grid;
  grid-template-columns: 4rem 1fr;
  align-items: start;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-tips > li > img {
  width: 4rem;
  height: 4rem;
  object-fit: contain;
}
.ext-tips h3 {
  display: inline;
  color: var(--ext-gold);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-tips small {
  margin-inline-start: var(--ext-space-2);
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-tips p {
  margin: var(--ext-space-2) 0 0;
  line-height: 1.5;
}
.ext-tips .ext-tips__once {
  grid-column: 1 / -1;
  background: color-mix(in srgb, var(--ext-verdict-caution) 10%, transparent);
}
.ext-tips__once ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
  gap: var(--ext-space-1) var(--ext-space-3);
  margin-top: var(--ext-space-2);
}
.ext-tips__once ul small {
  display: block;
  margin: 0;
}
</style>
