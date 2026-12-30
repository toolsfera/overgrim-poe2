<template>
  <section class="ext-part" data-tone="soft">
    <h4>
      {{ t(skip ? "upgrade.workshop.plan_anyway" : "upgrade.workshop.plan") }}
    </h4>
    <p v-if="!steps.length" class="ext-workshop__muted">
      {{ t("upgrade.workshop.plan_empty") }}
    </p>
    <ol v-else class="ext-workshop__steps">
      <li
        v-for="(step, index) in steps"
        :key="step.key"
        :data-done="progressOf(step.key).done"
        :data-next="index === nextIndex && !skip"
        :data-later="step.later"
        :title="step.later ? t('upgrade.workshop.later_hint') : undefined"
      >
        <b>{{ index + 1 }}</b>
        <img v-if="step.icon" :src="step.icon" alt="" />
        <span v-else />
        <div class="ext-workshop__step-body">
          <span v-if="index === nextIndex && !skip" class="ext-workshop__now">{{
            t("upgrade.workshop.now")
          }}</span>
          <span v-else-if="step.later" class="ext-workshop__muted">{{
            t("upgrade.workshop.later")
          }}</span>
          <p>{{ step.text }}</p>
          <ul v-if="step.list.length" class="ext-workshop__list">
            <li v-for="line in step.list" :key="line">{{ line }}</li>
          </ul>
          <AppCollapsible
            v-for="pool in step.pools"
            :key="pool.side"
            class="ext-workshop__pool"
            :data-empty="!pool.useful.length"
            :label="pool.summary"
          >
            <ul v-if="pool.useful.length" class="ext-workshop__list">
              <li v-for="line in pool.useful" :key="line">{{ line }}</li>
            </ul>
          </AppCollapsible>
          <!-- Essências e presságios que servem no passo, cada um com o carrinho. -->
          <ul
            v-if="step.picks.length || step.omens.length"
            class="ext-workshop__picks"
          >
            <li
              v-for="pick in [...step.picks, ...step.omens]"
              :key="pick.ref"
              :title="pick.detail"
            >
              <img v-if="pick.icon" :src="pick.icon" alt="" />
              <span>
                {{ pick.name }}
                <small v-if="pick.covers">{{ pick.covers }}</small>
              </span>
              <BuyButton :item="pick.ref" />
            </li>
          </ul>
        </div>
        <div class="ext-workshop__track">
          <BuyButton v-if="step.buy" :item="step.buy" />
          <template v-if="step.trackable">
            <AppCheckbox
              :model-value="progressOf(step.key).done"
              @update:model-value="setDone(step.key, $event)"
              >{{ t("upgrade.workshop.step_done") }}</AppCheckbox
            >
            <!-- O gasto só interessa depois de feito. -->
            <AppInput
              v-if="progressOf(step.key).done || progressOf(step.key).cost"
              :model-value="progressOf(step.key).cost || ''"
              type="number"
              min="0"
              step="any"
              class="ext-workshop__cost"
              :placeholder="t('upgrade.workshop.cost')"
              :aria-label="t('upgrade.workshop.cost')"
              @change="
                setCost(step.key, ($event.target as HTMLInputElement).value)
              "
            />
          </template>
        </div>
      </li>
    </ol>
    <p v-if="spent" class="ext-workshop__spent">
      {{ t("upgrade.workshop.spent") }}
      <PriceTag :amount="spent" currency="exalted" />
    </p>
  </section>
</template>

<script setup lang="ts">
import { toRef } from "vue";
import PriceTag from "../../pricing/PriceTag.vue";
import BuyButton from "../../trade/BuyButton.vue";
import { useExtI18n } from "../../i18n";
import { useWorkshopProgress } from "./use-workshop-progress";
import type { WorkshopStep } from "../workshop-steps";
import { AppCheckbox, AppCollapsible, AppInput } from "../../components";

const props = defineProps<{
  candidateId: string;
  steps: WorkshopStep[];
  /** A resposta foi trocar a peça: nenhum passo é o "agora". */
  skip: boolean;
}>();

const { t } = useExtI18n();
const { progressOf, setDone, setCost, nextIndex, spent } = useWorkshopProgress(
  () => props.candidateId,
  toRef(props, "steps"),
);
</script>

<style src="./item-workshop.css" scoped></style>
<style scoped>
.ext-workshop__now {
  color: var(--ext-gold);
  font-size: 0.8125rem;
}
.ext-workshop__picks {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-workshop__picks li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-space-2) var(--ext-space-3);
  border-radius: var(--ext-radius);
  background: var(--ext-cell);
}
.ext-workshop__picks li > span {
  display: grid;
  flex: 1;
  min-width: 0;
  line-height: 1.3;
}
.ext-workshop__picks img {
  width: 1.75rem;
  height: 1.75rem;
  object-fit: contain;
}
.ext-workshop__picks small {
  color: var(--ext-muted);
}
.ext-workshop__pool {
  margin-top: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: 0.875rem;
}
.ext-workshop__pool p {
  margin: 0;
}
.ext-workshop__pool[data-empty="true"] p {
  color: var(--ext-verdict-caution);
}
.ext-workshop__steps {
  display: grid;
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-workshop__steps > li {
  display: grid;
  grid-template-columns: 1.5rem 2.25rem minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--ext-space-3) var(--ext-space-4);
  padding: var(--ext-space-3);
  border-radius: var(--ext-radius);
}
.ext-workshop__steps > li:nth-child(odd) {
  background: color-mix(in srgb, var(--ext-bg) 35%, transparent);
}
.ext-workshop__steps > li > b {
  color: var(--ext-gold);
  font: normal 1.375rem/1 var(--ext-font-display);
  text-align: center;
}
.ext-workshop__steps > li > img {
  width: 2.25rem;
  height: 2.25rem;
  object-fit: contain;
}
.ext-workshop__steps > li[data-next="true"] {
  background: var(--ext-selected);
}
.ext-workshop__steps > li[data-later="true"] {
  opacity: var(--ext-dim);
}
.ext-workshop__steps > li[data-done="true"] {
  opacity: var(--ext-dim);
}
.ext-workshop__steps > li[data-done="true"] p {
  text-decoration: line-through;
}
.ext-workshop__step-body {
  display: grid;
  gap: var(--ext-space-1);
  min-width: 0;
}
.ext-workshop__step-body p {
  margin: 0;
}
.ext-workshop__list {
  display: grid;
  gap: var(--ext-space-1);
  margin: 0;
  padding-left: var(--ext-space-3);
  color: var(--ext-muted);
  font-size: 0.875rem;
  list-style: disc;
}
.ext-workshop__track {
  display: grid;
  gap: var(--ext-space-1);
  align-content: start;
}
.ext-workshop__cost {
  width: 6rem;
}
.ext-workshop__spent {
  display: flex;
  gap: var(--ext-space-2);
  margin: 0;
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
}
</style>
