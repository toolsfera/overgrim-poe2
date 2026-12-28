<template>
  <ArtPicker
    v-model="state.boss"
    :label="t('endgame.tabs.bosses')"
    :options="options"
  />
  <article v-if="boss" class="ext-sheet">
    <header class="ext-sheet__head">
      <img :src="endgameArt(boss.id)" alt="" />
      <div class="ext-sheet__title">
        <h3>{{ name(boss.name) }}</h3>
        <small>{{ english(boss.name) }}</small>
        <p class="ext-sheet__facts">
          <span>{{ name(boss.arena) }}</span>
          <small>{{ english(boss.arena) }}</small>
          <span v-if="boss.level">{{
            t("endgame.area_level", [boss.level])
          }}</span>
        </p>
      </div>
      <div class="ext-boss__actions">
        <ExtButton
          v-if="boss.mechanic && canOpenMechanic"
          icon="book"
          :label="t('endgame.see_mechanic')"
          @click="emit('mechanic', boss.mechanic)"
        />
        <ExtCheckbox
          :model-value="won.has(boss.id)"
          :label="t('endgame.won')"
          @update:model-value="setEndgameDone(char, bossMark(boss.id), $event)"
        />
      </div>
    </header>
    <div class="ext-sheet__cols">
      <div class="ext-sheet__col">
        <section class="ext-sheet__part">
          <h4>{{ t("endgame.first_time") }}</h4>
          <StepList :steps="boss.steps" />
        </section>
        <p v-if="boss.note" class="ext-sheet__care">
          <ExtIcon name="warning" /><RichText :text="boss.note" />
        </p>
        <section class="ext-sheet__part">
          <h4>{{ t("endgame.again") }}</h4>
          <p><RichText :text="boss.repeat" /></p>
        </section>
        <section v-if="boss.atlas" class="ext-sheet__part">
          <h4>{{ t("endgame.atlas_points") }}</h4>
          <p>{{ say(boss.atlas) }}</p>
        </section>
      </div>
      <div class="ext-sheet__col">
        <section v-if="boss.keys.length" class="ext-sheet__part">
          <h4>{{ t("endgame.key") }}</h4>
          <ItemPrices :key="boss.id" :lists="[{ items: boss.keys }]" />
        </section>
        <section v-if="boss.uniques.length" class="ext-sheet__part">
          <h4>{{ t("endgame.uniques") }}</h4>
          <ItemPrices
            :key="boss.id"
            :lists="[{ items: boss.uniques }]"
            kind="unique"
          />
        </section>
      </div>
    </div>
  </article>
</template>

<script lang="ts">
export default { name: "ExtEndgameBosses" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { EndgameBoss } from "../../core/endgame/endgame";
import { bossMark, type EndgameMarks } from "../../core/endgame/progress";
import { ExtButton, ExtCheckbox, ExtIcon } from "../components";
import { useExtI18n } from "../i18n";
import ArtPicker from "./ArtPicker.vue";
import { endgameState as state, setEndgameDone } from "./endgame-store";
import ItemPrices from "./ItemPrices.vue";
import RichText from "./RichText.vue";
import StepList from "./StepList.vue";
import { endgameArt, useNames } from "./use-endgame-data";

/** Os chefes supremos: do começo até a luta, a chave e o que cada um solta. */
const props = defineProps<{
  bosses: readonly EndgameBoss[];
  marks: EndgameMarks;
  char: string;
  canOpenMechanic?: boolean;
}>();
const emit = defineEmits<{ (e: "mechanic", id: string): void }>();
const { t } = useExtI18n();
const { say, name, english } = useNames();

const won = computed(
  () =>
    new Set(
      props.bosses
        .filter((b) => props.marks.done.includes(bossMark(b.id)))
        .map((b) => b.id),
    ),
);
const options = computed(() =>
  props.bosses.map((b) => ({
    id: b.id,
    name: b.name,
    ...(won.value.has(b.id)
      ? { state: t("endgame.beaten"), tone: "good" as const }
      : { state: t("endgame.not_beaten") }),
  })),
);
const boss = computed(
  () => props.bosses.find((b) => b.id === state.boss) ?? props.bosses[0],
);
</script>

<style src="./sheet.css"></style>
<style scoped>
.ext-boss__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-3);
}
</style>
