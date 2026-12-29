<template>
  <section class="ext-part ext-tips__once" data-tone="care">
    <p>
      <ExtIcon name="warning" />
      <span>
        <b>{{ t("endgame.one_try") }}</b>
        {{ t("endgame.one_try_hint") }}
      </span>
    </p>
    <ExtCells
      :cells="
        oneTry.map((map) => ({
          key: map.en,
          title: name(map),
          note: english(map),
        }))
      "
    />
  </section>
  <ExtBand
    v-for="group in groups"
    :key="group.id"
    :title="t(`endgame.tip_groups.${group.id}`)"
    :note="t(`endgame.tip_groups.${group.id}_hint`)"
  >
    <TipRows :tips="group.tips" />
  </ExtBand>
</template>

<script lang="ts">
export default { name: "ExtEndgameTips" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { EndgameTip } from "../../core/endgame/endgame";
import type { LocalizedText } from "../../core/waystone/types";
import { ExtBand, ExtCells, ExtIcon } from "../components";
import { useExtI18n } from "../i18n";
import TipRows from "./TipRows.vue";
import { useNames } from "./use-endgame-data";

/** Como tirar mais dos mapas, na ordem em que se decide: antes de abrir, para onde ir, o que enfrentar. */
const props = defineProps<{
  tips: readonly EndgameTip[];
  oneTry: readonly LocalizedText[];
}>();
const { t } = useExtI18n();
const { name, english } = useNames();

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
</style>
