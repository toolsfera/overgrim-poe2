<template>
  <ToolPanel :title="t('league_mechanics.title')" banner="endgame-castles">
    <template v-if="data && mechanic && !error" #toolbar>
      <ArtPicker
        v-model="state.mechanic"
        :label="t('league_mechanics.main')"
        :options="data.mechanics.filter((m) => m.kind !== 'extra')"
      />
      <div
        class="ext-mech__extra"
        role="group"
        :aria-label="t('league_mechanics.extra')"
      >
        <span>{{ t("league_mechanics.extra") }}</span>
        <button
          v-for="extra in data.mechanics.filter((m) => m.kind === 'extra')"
          :key="extra.id"
          type="button"
          class="ext-chip"
          :aria-pressed="extra.id === mechanic.id"
          :title="extra.name.en"
          @click="state.mechanic = extra.id"
        >
          <img :src="endgameArt(extra.id)" alt="" />
          {{ name(extra.name) }}
        </button>
      </div>
    </template>
    <template #notice><GameDataStale /></template>
    <ExtNote
      v-if="error"
      tone="bad"
      :text="t('reference.load_error', [error])"
    />
    <template v-else-if="data && mechanic">
      <article class="ext-sheet">
        <header class="ext-sheet__head">
          <img :src="endgameArt(mechanic.id)" alt="" />
          <div class="ext-sheet__title">
            <h3>{{ name(mechanic.name) }}</h3>
            <small>{{ english(mechanic.name) }}</small>
            <p>{{ say(mechanic.what) }}</p>
          </div>
          <ExtButton
            v-if="mechanic.boss && openWidget"
            icon="boss"
            :label="t('league_mechanics.boss')"
            @click="openBoss(mechanic.boss)"
          />
        </header>
        <div class="ext-sheet__cols">
          <div class="ext-sheet__col">
            <section class="ext-sheet__part">
              <h4>{{ t("league_mechanics.steps") }}</h4>
              <StepList :steps="mechanic.steps" />
            </section>
            <ul v-if="mechanic.care.length" class="ext-sheet__care">
              <li v-for="(care, i) in mechanic.care" :key="i">
                <ExtIcon name="warning" /><RichText :text="care" />
              </li>
            </ul>
            <section
              v-for="part in mechanic.more"
              :key="part.title.en"
              class="ext-sheet__part"
            >
              <div class="ext-sheet__part-head">
                <img
                  v-if="part.item || part.art"
                  class="ext-sheet__part-art"
                  :src="part.item ? itemIcon(part.item) : endgameArt(part.art!)"
                  alt=""
                />
                <h4>{{ say(part.title) }}</h4>
              </div>
              <ul class="ext-sheet__points">
                <li v-for="(point, i) in part.points" :key="i">
                  <RichText :text="point" />
                </li>
              </ul>
            </section>
          </div>
          <div class="ext-sheet__col">
            <section v-if="mechanic.tablet" class="ext-sheet__part">
              <h4>{{ t("league_mechanics.tablet") }}</h4>
              <ItemPrices
                :key="mechanic.id"
                :lists="[{ items: [mechanic.tablet] }]"
              />
            </section>
            <section v-if="mechanic.rewards.length" class="ext-sheet__part">
              <h4>{{ t("league_mechanics.rewards") }}</h4>
              <ItemPrices :key="mechanic.id" :lists="rewards" />
            </section>
            <section v-if="mechanic.passives.length" class="ext-sheet__part">
              <h4>{{ t("league_mechanics.passives") }}</h4>
              <ul class="ext-list ext-mech__passives">
                <li v-for="passive in mechanic.passives" :key="passive.name.en">
                  <strong>{{ name(passive.name) }}</strong>
                  <small>{{ english(passive.name) }}</small>
                  <span>{{ name(passive.effect) }}</span>
                </li>
              </ul>
            </section>
          </div>
        </div>
      </article>
      <ExtNote :text="t('endgame.reviewed', [data.patch])" />
    </template>
    <ExtNote v-else :text="t('reference.loading')" />
  </ToolPanel>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import { loadMechanics } from "../../adapters/ext-data/load-crafting-data";
import { ExtButton, ExtIcon, ExtNote } from "../components";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";
import GameDataStale from "../game-data/GameDataStale.vue";
import ToolPanel from "../tools/ToolPanel.vue";
import ArtPicker from "./ArtPicker.vue";
import { endgameState as state } from "./endgame-store";
import ItemPrices from "./ItemPrices.vue";
import RichText from "./RichText.vue";
import StepList from "./StepList.vue";
import { endgameArt, useLoaded, useNames } from "./use-endgame-data";

const { t } = useExtI18n();
const { say, name, english } = useNames();
const openWidget = useOpenWidget();
const { data, error } = useLoaded(loadMechanics);
const mechanic = computed(
  () =>
    data.value?.mechanics.find((m) => m.id === state.mechanic) ??
    data.value?.mechanics[0],
);
const rewards = computed(() =>
  (mechanic.value?.rewards ?? []).map(({ note, items }) => ({
    note,
    items,
  })),
);
/** O passo a passo do chefe fica na janela Endgame. */
function openBoss(id: string) {
  state.boss = id;
  state.tab = "bosses";
  openWidget?.("ext-endgame");
}
</script>

<style src="./sheet.css"></style>
<style scoped>
.ext-mech__extra {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-mech__extra > span {
  margin-inline-end: var(--ext-space-2);
  color: var(--ext-muted);
}
.ext-mech__passives li {
  padding: var(--ext-pad-row);
  line-height: 1.45;
}
.ext-mech__passives small {
  margin-inline-start: var(--ext-space-2);
}
.ext-mech__passives span {
  display: block;
}
</style>
