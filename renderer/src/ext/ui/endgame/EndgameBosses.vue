<template>
  <ExtPickSheet v-if="boss" ref="layout">
    <template #list>
      <div class="ext-pick-group">
        <h3>{{ t("endgame.tabs.bosses") }}</h3>
        <p>{{ t("endgame.beaten_count", [won.size, bosses.length]) }}</p>
        <div
          class="ext-pick-group__rows"
          role="listbox"
          :aria-label="t('endgame.tabs.bosses')"
        >
          <ExtPickRow
            v-for="row in bosses"
            :key="row.id"
            :image="endgameArt(row.id)"
            :name="name(row.name)"
            :note="english(row.name)"
            :selected="row.id === boss.id"
            :quiet="won.has(row.id)"
            @click="pick(row.id)"
          >
            <template v-if="won.has(row.id)" #end>
              <ExtIcon
                class="ext-boss__won"
                name="check"
                :title="t('endgame.beaten')"
              />
            </template>
          </ExtPickRow>
        </div>
      </div>
    </template>
    <div class="ext-boss">
      <ExtSheetHead
        :image="endgameArt(boss.id)"
        :title="name(boss.name)"
        :note="where"
      >
        <template #actions>
          <ExtButton
            v-if="boss.mechanic && canOpenMechanic"
            icon="book"
            :label="t('endgame.see_mechanic')"
            @click="emit('mechanic', boss.mechanic)"
          />
          <ExtButton
            :variant="won.has(boss.id) ? 'ghost' : 'primary'"
            :icon="won.has(boss.id) ? 'undo' : 'check'"
            :label="t(won.has(boss.id) ? 'endgame.undo' : 'endgame.won')"
            @click="setEndgameDone(char, bossMark(boss.id), !won.has(boss.id))"
          />
        </template>
      </ExtSheetHead>
      <div v-if="boss.note" class="ext-part" data-tone="care">
        <p><ExtIcon name="warning" /><RichText :text="boss.note" /></p>
      </div>
      <div class="ext-parts">
        <div>
          <section class="ext-part">
            <h4>{{ t("endgame.first_time") }}</h4>
            <StepList :steps="boss.steps" />
          </section>
          <section class="ext-part">
            <h4>{{ t("endgame.again") }}</h4>
            <p><RichText :text="boss.repeat" /></p>
          </section>
          <section v-if="boss.atlas" class="ext-part">
            <h4>{{ t("endgame.atlas_points") }}</h4>
            <p>{{ say(boss.atlas) }}</p>
          </section>
        </div>
        <div class="ext-boss__items">
          <section v-if="boss.keys.length" class="ext-part" data-tone="soft">
            <h4>
              {{ t("endgame.key") }}
              <small v-if="entry">
                {{ t("endgame.key_total") }} <PriceTag :divines="entry" />
              </small>
            </h4>
            <ItemPrices :key="boss.id" :lists="[{ items: boss.keys }]" />
          </section>
          <section v-if="boss.uniques.length" class="ext-part" data-tone="soft">
            <h4>
              {{ t("endgame.uniques") }}
              <small v-if="boss.uniques.length > 1">{{
                t("endgame.uniques_hint")
              }}</small>
            </h4>
            <ItemPrices
              :key="boss.id"
              :lists="[{ items: boss.uniques }]"
              kind="unique"
            />
          </section>
        </div>
      </div>
    </div>
  </ExtPickSheet>
</template>

<script lang="ts">
export default { name: "ExtEndgameBosses" };
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { priceByName } from "../../adapters/ee2-data/known-uniques";
import type { EndgameBoss } from "../../core/endgame/endgame";
import { bossMark, type EndgameMarks } from "../../core/endgame/progress";
import {
  ExtButton,
  ExtIcon,
  ExtPickRow,
  ExtPickSheet,
  ExtSheetHead,
} from "../components";
import { useExtI18n } from "../i18n";
import PriceTag from "../pricing/PriceTag.vue";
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
const boss = computed(
  () => props.bosses.find((b) => b.id === state.boss) ?? props.bosses[0],
);
/** Só soma quando toda chave tem preço: uma entrada pela metade engana. */
const entry = computed(() => {
  const prices = (boss.value?.keys ?? []).map(
    ({ item, count }) => (priceByName("ITEM", item) ?? NaN) * count,
  );
  const total = prices.reduce((sum, price) => sum + price, 0);
  return prices.length > 1 && total > 0 ? total : undefined;
});
const where = computed(() =>
  boss.value
    ? [
        english(boss.value.name),
        name(boss.value.arena),
        boss.value.level && t("endgame.area_level", [boss.value.level]),
      ]
        .filter(Boolean)
        .join(", ")
    : "",
);

const layout = useTemplateRef("layout");
function pick(id: string) {
  state.boss = id;
  return layout.value?.reveal();
}
</script>

<style scoped>
.ext-boss__won {
  color: var(--ext-verdict-run);
}
/* O fundo vai até o fim da ficha. */
.ext-boss__items {
  background: color-mix(in srgb, var(--ext-ink) 4%, transparent);
}
.ext-boss__items > .ext-part {
  background: none;
}
</style>
