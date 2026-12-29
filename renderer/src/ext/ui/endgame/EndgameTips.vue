<template>
  <section class="ext-part ext-tips__once" data-tone="care">
    <p>
      <ExtIcon name="warning" />
      <span>
        <b>{{ t("endgame.one_try") }}</b>
        {{ t("endgame.one_try_hint") }}
      </span>
    </p>
    <ul>
      <li v-for="map in oneTry" :key="map.en">
        {{ name(map) }} <small>{{ english(map) }}</small>
      </li>
    </ul>
  </section>
  <ExtBand
    v-for="group in groups"
    :key="group.id"
    :title="t(`endgame.tip_groups.${group.id}`)"
    :note="t(`endgame.tip_groups.${group.id}_hint`)"
  >
    <ul class="ext-tips">
      <ExtStepRow
        v-for="tip in group.tips"
        :key="tip.id"
        :image="tip.item ? itemIcon(tip.item) : endgameArt(tip.art!)"
        :title="say(tip.name)"
        :note="english(tip.name)"
      >
        <ul class="ext-tips__points">
          <li v-for="(point, i) in tip.points" :key="i">
            <RichText :text="point" />
          </li>
        </ul>
      </ExtStepRow>
    </ul>
  </ExtBand>
</template>

<script lang="ts">
export default { name: "ExtEndgameTips" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import type { EndgameTip } from "../../core/endgame/endgame";
import type { LocalizedText } from "../../core/waystone/types";
import { ExtBand, ExtIcon, ExtStepRow } from "../components";
import { useExtI18n } from "../i18n";
import RichText from "./RichText.vue";
import { endgameArt, useNames } from "./use-endgame-data";

/** Como tirar mais dos mapas, na ordem em que se decide: antes de abrir, para onde ir, o que enfrentar. */
const props = defineProps<{
  tips: readonly EndgameTip[];
  oneTry: readonly LocalizedText[];
}>();
const { t } = useExtI18n();
const { say, name, english } = useNames();

const BEFORE = ["waystones", "waystone-craft", "tablets"];
const BOSSES = ["powerful", "cities"];
/** Dica nova sem grupo entra no Atlas, que é o assunto da janela. */
const groupOf = (id: string) =>
  BEFORE.includes(id) ? "before" : BOSSES.includes(id) ? "bosses" : "atlas";
const groups = computed(() =>
  (["before", "atlas", "bosses"] as const).map((id) => ({
    id,
    tips: props.tips.filter((tip) => groupOf(tip.id) === id),
  })),
);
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
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  gap: var(--ext-space-2) var(--ext-space-5);
  margin-top: var(--ext-space-1);
}
.ext-tips__once {
  border-radius: var(--ext-radius);
}
.ext-tips__once b {
  color: var(--ext-verdict-caution);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-tips__once p > span {
  display: grid;
}
.ext-tips__once ul {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2) var(--ext-space-5);
  padding-inline-start: calc(1.25rem + var(--ext-space-2));
}
.ext-tips__once small {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
</style>
