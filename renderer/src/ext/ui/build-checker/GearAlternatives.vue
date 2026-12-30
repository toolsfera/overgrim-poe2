<template>
  <section
    class="ext-piece-view__meanwhile"
    :aria-label="t('build_checker.gear.alternatives')"
  >
    <div :id="alternativesId" class="ext-piece-view__options">
      <div>
        <h5>{{ t("build_checker.gear.usable_bases") }}</h5>
        <ul v-if="baseOptions.length">
          <li v-for="option in visibleBases" :key="option.ref">
            <AppTradeOfferRow
              :image="option.icon"
              :name="option.name"
              :note="[option.summary, option.lines.join(', ')]"
            >
              <template #buy
                ><BuyButton :item="option.ref" kind="base"
              /></template>
            </AppTradeOfferRow>
            <AppCollapsible
              v-if="alternativesOpen && option.skills.length"
              :label="option.skillLabel"
            >
              <ul class="ext-piece-view__base-skills">
                <li v-for="skill in option.skills" :key="skill.variant">
                  <span>{{ localGemName(skill.name) }}</span>
                  <small v-if="!option.sharedRange">{{
                    skillLevels(skill.range)
                  }}</small>
                </li>
              </ul>
            </AppCollapsible>
          </li>
        </ul>
        <p v-else>
          {{
            t(
              hasCurrent
                ? "build_checker.gear.base_best"
                : "build_checker.gear.base_none",
            )
          }}
        </p>
        <AppButton
          v-if="canListBases"
          small
          variant="ghost"
          icon="table"
          :label="t('build_checker.gear.bases')"
          :hint="t('build_checker.gear.bases_hint', { slot: slotName })"
          @click="emit('openBases')"
        />
      </div>

      <div>
        <h5>{{ t("build_checker.gear.uniques") }}</h5>
        <ul v-if="uniqueOptions.length">
          <li v-for="option in visibleUniques" :key="option.ref">
            <AppTradeOfferRow
              :image="option.icon"
              :name="option.name"
              unique
              :note="[
                t(
                  'build_checker.gear.unique_note',
                  { n: option.matches, level: option.level },
                  option.matches,
                ),
              ]"
            >
              <template #buy
                ><PriceTag :divines="option.divines" /><BuyButton
                  :item="option.ref"
                  kind="unique"
              /></template>
            </AppTradeOfferRow>
          </li>
        </ul>
        <p v-else>{{ t("build_checker.gear.uniques_none") }}</p>
      </div>

      <div>
        <h5>{{ t("build_checker.gear.craft") }}</h5>
        <p>{{ craft.verdict }}</p>
        <ul v-if="craft.step">
          <li>
            <AppTradeOfferRow
              :image="craft.step.icon"
              icon="craft"
              :name="craft.step.text"
              :note="[
                t('build_checker.gear.craft_step'),
                craft.step.list.join(', '),
              ]"
            />
          </li>
        </ul>
        <span v-if="canOpen" class="ext-piece-view__links">
          <AppButton
            v-if="canWorkshop"
            small
            variant="ghost"
            icon="craft"
            :label="t('build_checker.gear.workshop')"
            @click="emit('openWorkshop')"
          />
          <AppButton
            v-if="canListMods"
            small
            variant="ghost"
            icon="list"
            :label="t('build_checker.gear.mods')"
            :hint="t('build_checker.gear.mods_hint', { slot: slotName })"
            @click="emit('openMods')"
          />
        </span>
      </div>
    </div>
    <AppButton
      v-if="hasMoreAlternatives"
      class="ext-piece-view__options-toggle"
      variant="ghost"
      :aria-controls="alternativesId"
      :aria-expanded="alternativesOpen"
      :label="
        t(
          alternativesOpen
            ? 'build_checker.gear.alternatives_less'
            : 'build_checker.gear.alternatives_more',
        )
      "
      @click="alternativesOpen = !alternativesOpen"
    />
  </section>
</template>

<script lang="ts">
export default { name: "ExtGearAlternatives" };
</script>

<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { localGemName } from "../../adapters/ee2-data/gem-text";
import { AppButton, AppCollapsible, AppTradeOfferRow } from "../components";
import { useExtI18n } from "../i18n";
import PriceTag from "../pricing/PriceTag.vue";
import BuyButton from "../trade/BuyButton.vue";
import { useGearBaseText } from "./use-gear-base-text";
import type { GearCraft } from "./use-gear-craft";
import type { GearBaseOption } from "./use-gear-options";
import type { SlotUnique } from "./use-slot-uniques";

/**
 * O que serve enquanto não se chega na peça do guia: bases, únicas e o craft da vestida. É a
 * terceira linha de `.ext-piece-view`, a que ocupa a altura que sobrar.
 */
const props = defineProps<{
  slotName: string;
  /** Já há uma base vestida: sem opção melhor, a mensagem é outra. */
  hasCurrent: boolean;
  baseOptions: readonly GearBaseOption[];
  uniqueOptions: readonly SlotUnique[];
  craft: GearCraft;
  /** Há como abrir outra janela a partir daqui. */
  canOpen: boolean;
  canListBases: boolean;
  canWorkshop: boolean;
  canListMods: boolean;
}>();
const emit = defineEmits<{
  (event: "openBases" | "openWorkshop" | "openMods"): void;
}>();
const { t } = useExtI18n();
const { skillLevels } = useGearBaseText();

const alternativesId = useId();
const alternativesOpen = ref(false);
/** Quantas de cada tipo aparecem antes de "Ver mais". */
const FIRST = 3;
const visibleBases = computed(() =>
  alternativesOpen.value
    ? props.baseOptions
    : props.baseOptions.slice(0, FIRST),
);
const visibleUniques = computed(() =>
  alternativesOpen.value
    ? props.uniqueOptions
    : props.uniqueOptions.slice(0, FIRST),
);
const hasMoreAlternatives = computed(
  () =>
    props.baseOptions.some(({ skills }) => skills.length) ||
    props.baseOptions.length > FIRST ||
    props.uniqueOptions.length > FIRST,
);
</script>

<style scoped>
.ext-piece-view__meanwhile :is(h5, p) {
  margin: 0;
}
/* O que serve enquanto isso: é a parte que ocupa a altura que sobrar. */
.ext-piece-view__meanwhile {
  background: color-mix(in srgb, var(--ext-ink) 4%, transparent);
}
.ext-piece-view__options {
  display: grid;
  gap: var(--ext-space-4);
  padding: var(--ext-pad-part);
}
.ext-piece-view__options > div {
  display: grid;
  align-content: start;
  gap: var(--ext-space-2);
  min-width: 0;
}
.ext-piece-view__options h5 {
  color: var(--ext-ink);
  font: normal var(--ext-text-lg) var(--ext-font-display);
}
.ext-piece-view__options ul {
  display: grid;
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-piece-view__options p {
  color: var(--ext-muted);
}
.ext-piece-view__options > div > .ext-button {
  justify-self: start;
}
.ext-piece-view .ext-piece-view__options-toggle {
  width: 100%;
}
.ext-piece-view__base-skills li {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--ext-space-2);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-piece-view__links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
/* O contêiner é a ficha (`.ext-piece-view`, em GearDetail). */
@container (min-width: 44rem) {
  .ext-piece-view__options {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
