<template>
  <AppMasterDetail v-if="layout" ref="sheet">
    <template #list>
      <div class="ext-pick-group">
        <h3>{{ t("stash_guide.tabs.layouts") }}</h3>
        <div
          class="ext-pick-group__rows"
          role="listbox"
          :aria-label="t('stash_guide.tabs.layouts')"
        >
          <AppSelectableRow
            v-for="row in layouts"
            :key="row.id"
            :name="row.name"
            :note="row.note"
            :selected="row.id === layout.id"
            @click="pick(row.id)"
          />
        </div>
      </div>
    </template>
    <div>
      <AppDetailHeader :title="say(layout.name)" :note="costText">
        <template #actions>
          <AppButton
            :label="t('stash_guide.see_affinity')"
            @click="state.tab = 'affinity'"
          />
        </template>
      </AppDetailHeader>
      <ul class="ext-stashg-chest">
        <li v-for="row in rows" :key="row.id">
          <h4>{{ row.name }}</h4>
          <p>{{ row.what }}</p>
          <small>{{
            row.affinity
              ? t("stash_guide.tab_affinity", [row.affinity])
              : t("stash_guide.no_affinity")
          }}</small>
          <small :data-owned="row.owned || undefined">{{
            row.owned ? t("stash_guide.owned") : points(row.points)
          }}</small>
        </li>
      </ul>
      <section class="ext-part">
        <h4>{{ t("stash_guide.daily") }}</h4>
        <StepList :steps="STASH_DAILY" />
      </section>
    </div>
  </AppMasterDetail>
</template>

<script lang="ts">
export default { name: "ExtStashLayouts" };
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { layoutCost, type StashData } from "../../core/reference/stash";
import {
  AppButton,
  AppSelectableRow,
  AppMasterDetail,
  AppDetailHeader,
} from "../components";
import StepList from "../endgame/StepList.vue";
import { useNames } from "../endgame/use-endgame-data";
import { useExtI18n } from "../i18n";
import { STASH_DAILY } from "./stash-guide-messages";
import { stashGuide as state } from "./stash-guide-store";

/** Baús prontos para copiar, do que não custa nada ao de quem faz mapas todo dia. */
const props = defineProps<{ data: StashData }>();
const { t } = useExtI18n();
const { say, name } = useNames();

const points = (total: number) =>
  total ? t("stash_guide.points", [total]) : t("stash_guide.zero");
const layouts = computed(() =>
  props.data.layouts.map((layout) => ({
    id: layout.id,
    name: say(layout.name),
    note: points(layoutCost(props.data.tabs, layout, state.owned).total),
  })),
);
const layout = computed(() =>
  props.data.layouts.find((layout) => layout.id === state.layout),
);
const cost = computed(() =>
  layout.value
    ? layoutCost(props.data.tabs, layout.value, state.owned)
    : { total: 0, missing: 0 },
);
const costText = computed(() => {
  const { total, missing } = cost.value;

  if (!total) {
    return t("stash_guide.free");
  }

  const rest =
    missing === 0
      ? t("stash_guide.have_all")
      : missing < total
        ? t("stash_guide.missing", [missing])
        : t("stash_guide.free_included");
  return `${points(total)} ${rest}`;
});
/** Aba especial já recebe o tipo dela; estas duas guardam de tudo. */
const TAKES_ANYTHING = new Set(["quad", "merchant"]);
const rows = computed(() =>
  (layout.value?.tabs ?? []).map((row, i) => {
    const bought = props.data.tabs.find((tab) => tab.id === row.tab);
    const own = row.affinity ? say(row.affinity) : "";
    return {
      id: row.tab ?? String(i),
      name: bought ? name(bought.name) : row.name ? say(row.name) : "",
      what: say(row.what),
      affinity:
        bought && !TAKES_ANYTHING.has(bought.id) ? name(bought.name) : own,
      points: bought?.points ?? 0,
      owned: !!bought && state.owned.includes(bought.id),
    };
  }),
);

const sheet = useTemplateRef("sheet");

function pick(id: string) {
  state.layout = id;
  return sheet.value?.reveal();
}
</script>

<style scoped>
/* O baú desenhado: uma aba ao lado da outra, cada uma com a cor dela. */
.ext-stashg-chest {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0 var(--ext-space-5) var(--ext-space-4);
  list-style: none;
}
.ext-stashg-chest li {
  --tab: var(--ext-bronze);
  display: grid;
  align-content: start;
  gap: var(--ext-space-2);
  padding-bottom: var(--ext-space-4);
  background: var(--ext-well);
  line-height: 1.5;
}
.ext-stashg-chest li:nth-child(4n + 2) {
  --tab: var(--ext-verdict-run);
}
.ext-stashg-chest li:nth-child(4n + 3) {
  --tab: var(--ext-rarity-magic);
}
.ext-stashg-chest li:nth-child(4n) {
  --tab: var(--ext-muted);
}
.ext-stashg-chest h4 {
  margin: 0 0 var(--ext-space-1);
  padding: var(--ext-space-2) var(--ext-space-3);
  background: color-mix(in srgb, var(--tab) 45%, var(--ext-bg));
  color: var(--ext-ink);
  font: normal var(--ext-text-md) / 1.3 var(--ext-font-display);
}
.ext-stashg-chest :is(p, small) {
  margin: 0;
  padding-inline: var(--ext-space-3);
}
.ext-stashg-chest small {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-stashg-chest small[data-owned] {
  color: var(--ext-verdict-run);
}
</style>
