<template>
  <ToolPanel :title="t('league_mechanics.title')" banner="endgame-castles">
    <template #notice><GameDataStale /></template>
    <ExtNote
      v-if="error"
      tone="bad"
      :text="t('reference.load_error', [error])"
    />
    <template v-else-if="data && mechanic">
      <ExtPickSheet ref="layout">
        <template #list>
          <div v-for="group in groups" :key="group.id" class="ext-pick-group">
            <h3>{{ t(`league_mechanics.${group.id}`) }}</h3>
            <div
              class="ext-pick-group__rows"
              role="listbox"
              :aria-label="t(`league_mechanics.${group.id}`)"
            >
              <ExtPickRow
                v-for="row in group.rows"
                :key="row.id"
                :image="endgameArt(row.id)"
                :name="name(row.name)"
                :note="english(row.name)"
                :selected="row.id === mechanic.id"
                @click="pick(row.id)"
              />
            </div>
          </div>
        </template>
        <div>
          <ExtSheetHead
            :image="endgameArt(mechanic.id)"
            :title="name(mechanic.name)"
            :note="english(mechanic.name)"
          >
            <template v-if="mechanic.boss && openWidget" #actions>
              <ExtButton
                icon="boss"
                :label="t('league_mechanics.boss')"
                @click="openBoss(mechanic.boss)"
              />
            </template>
          </ExtSheetHead>
          <p class="ext-part" data-tone="goal">{{ say(mechanic.what) }}</p>
          <ul v-if="mechanic.care.length" class="ext-part" data-tone="care">
            <li v-for="(care, i) in mechanic.care" :key="i">
              <ExtIcon name="warning" /><RichText :text="care" />
            </li>
          </ul>
          <div class="ext-parts">
            <div>
              <section class="ext-part">
                <h4>{{ t("league_mechanics.steps") }}</h4>
                <StepList :steps="mechanic.steps" />
              </section>
              <section
                v-for="part in mechanic.more"
                :key="part.title.en"
                class="ext-part"
              >
                <h4 class="ext-mech__more">
                  <img
                    v-if="part.item || part.art"
                    :src="
                      part.item ? itemIcon(part.item) : endgameArt(part.art!)
                    "
                    alt=""
                  />
                  {{ say(part.title) }}
                </h4>
                <ul class="ext-mech__points">
                  <li v-for="(point, i) in part.points" :key="i">
                    <RichText :text="point" />
                  </li>
                </ul>
              </section>
            </div>
            <div v-if="hasSide" class="ext-mech__side">
              <section v-if="mechanic.tablet" class="ext-part">
                <h4>{{ t("league_mechanics.tablet") }}</h4>
                <ItemPrices
                  :key="mechanic.id"
                  :lists="[{ items: [mechanic.tablet] }]"
                />
              </section>
              <section v-if="mechanic.rewards.length" class="ext-part">
                <h4>{{ t("league_mechanics.rewards") }}</h4>
                <ItemPrices :key="mechanic.id" :lists="rewards" />
              </section>
              <section v-if="mechanic.passives.length" class="ext-part">
                <h4>{{ t("league_mechanics.passives") }}</h4>
                <ul class="ext-mech__points">
                  <li
                    v-for="passive in mechanic.passives"
                    :key="passive.name.en"
                  >
                    <strong>{{ name(passive.name) }}</strong>
                    <small>{{ english(passive.name) }}</small>
                    <span>{{ name(passive.effect) }}</span>
                  </li>
                </ul>
              </section>
            </div>
          </div>
        </div>
      </ExtPickSheet>
      <ExtNote :text="t('endgame.reviewed', [data.patch])" />
    </template>
    <ExtNote v-else :text="t('reference.loading')" />
  </ToolPanel>
</template>

<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import { loadMechanics } from "../../adapters/ext-data/load-crafting-data";
import {
  ExtButton,
  ExtIcon,
  ExtNote,
  ExtPickRow,
  ExtPickSheet,
  ExtSheetHead,
} from "../components";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";
import GameDataStale from "../game-data/GameDataStale.vue";
import ToolPanel from "../tools/ToolPanel.vue";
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
const hasSide = computed(() => {
  const { tablet, rewards = [], passives = [] } = mechanic.value ?? {};
  return Boolean(tablet) || rewards.length + passives.length > 0;
});
const rewards = computed(() =>
  (mechanic.value?.rewards ?? []).map(({ note, items }) => ({
    note,
    items,
  })),
);
const groups = computed(() =>
  (["main", "extra"] as const).map((id) => ({
    id,
    rows: (data.value?.mechanics ?? []).filter(
      ({ kind }) => (kind === "extra") === (id === "extra"),
    ),
  })),
);

const layout = useTemplateRef("layout");
function pick(id: string) {
  state.mechanic = id;
  return layout.value?.reveal();
}
/** O passo a passo do chefe fica na janela Endgame. */
function openBoss(id: string) {
  state.boss = id;
  state.tab = "bosses";
  openWidget?.("ext-endgame");
}
</script>

<style scoped>
.ext-mech__side {
  background: color-mix(in srgb, var(--ext-ink) 4%, transparent);
}
.ext-mech__more {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-mech__more img {
  flex: none;
  width: 2.25rem;
  height: 2.25rem;
  object-fit: contain;
}
.ext-mech__points {
  display: grid;
  gap: var(--ext-space-3);
}
.ext-mech__points small {
  margin-inline-start: var(--ext-space-2);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-mech__points li > span:not(.ext-rich) {
  display: block;
  color: var(--ext-muted);
}
</style>
