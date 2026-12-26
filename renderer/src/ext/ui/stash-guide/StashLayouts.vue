<template>
  <ExtTabs
    v-model="state.layout"
    :label="t('stash_guide.tabs.layouts')"
    :tabs="layouts"
  />
  <template v-if="layout">
    <p class="ext-stashg-cost">
      <template v-if="!cost.total">{{ t("stash_guide.free") }}</template>
      <template v-else>
        <strong>{{ t("stash_guide.points", [cost.total]) }}</strong>
        {{
          cost.missing === 0
            ? t("stash_guide.have_all")
            : cost.missing < cost.total
              ? t("stash_guide.missing", [cost.missing])
              : t("stash_guide.free_included")
        }}
      </template>
    </p>
    <table class="ext-table ext-stashg-layout">
      <thead>
        <tr>
          <th>{{ t("stash_guide.tab") }}</th>
          <th>{{ t("stash_guide.goes_there") }}</th>
          <th>{{ t("stash_guide.tabs.affinity") }}</th>
          <th class="ext-table__num">{{ t("stash_guide.price") }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.id">
          <th scope="row">{{ row.name }}</th>
          <td>{{ row.what }}</td>
          <td>{{ row.affinity }}</td>
          <td class="ext-table__num">
            <span v-if="row.owned" class="ext-stashg-owned">{{
              t("stash_guide.owned")
            }}</span>
            <template v-else>{{
              row.points || t("stash_guide.zero")
            }}</template>
          </td>
        </tr>
      </tbody>
    </table>
  </template>
</template>

<script lang="ts">
export default { name: "ExtStashLayouts" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { layoutCost, type StashData } from "../../core/reference/stash";
import { ExtTabs } from "../components";
import { useNames } from "../endgame/use-endgame-data";
import { useExtI18n } from "../i18n";
import { stashGuide as state } from "./stash-guide-store";

/** Baús prontos para copiar, do que não custa nada ao de quem faz mapas todo dia. */
const props = defineProps<{ data: StashData }>();
const { t } = useExtI18n();
const { say, name } = useNames();

const layouts = computed(() =>
  props.data.layouts.map(({ id, name }) => ({ value: id, label: say(name) })),
);
const layout = computed(() =>
  props.data.layouts.find((l) => l.id === state.layout),
);
const cost = computed(() =>
  layout.value
    ? layoutCost(props.data.tabs, layout.value, state.owned)
    : { total: 0, missing: 0 },
);
/** Aba especial já recebe o tipo dela; estas duas guardam de tudo. */
const TAKES_ANYTHING = new Set(["quad", "merchant"]);
const rows = computed(() =>
  (layout.value?.tabs ?? []).map((row, i) => {
    const bought = props.data.tabs.find((tab) => tab.id === row.tab);
    const own = row.affinity ? say(row.affinity) : "—";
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
</script>

<style scoped>
.ext-stashg-cost {
  margin: 0;
  line-height: 1.45;
}
.ext-stashg-cost strong {
  color: var(--ext-gold);
}
.ext-stashg-owned {
  color: var(--ext-verdict-run);
}
</style>
