<template>
  <ExtTabs
    v-model="state.style"
    :label="t('stash_guide.style')"
    :tabs="styles"
  />
  <section v-if="advice" class="ext-stashg-next">
    <div>
      <span>{{ t("stash_guide.next") }}</span>
      <template v-if="advice.waiting">
        <p>{{ say(advice.waiting) }}</p>
      </template>
      <template v-else-if="advice.next">
        <h3>
          {{ name(advice.next.name) }}
          <small>{{ t("stash_guide.points", [advice.next.points]) }}</small>
        </h3>
        <p>{{ say(advice.next.holds) }}</p>
      </template>
      <p v-else>{{ t("stash_guide.enough") }}</p>
    </div>
    <dl>
      <template v-if="advice.then.length">
        <dt>{{ t("stash_guide.then") }}</dt>
        <dd>{{ names(advice.then) }}</dd>
      </template>
      <template v-if="advice.skip.length">
        <dt>{{ t("stash_guide.skip") }}</dt>
        <dd>{{ names(advice.skip) }}</dd>
      </template>
    </dl>
  </section>

  <p class="ext-stashg-hint">{{ t("stash_guide.mark") }}</p>
  <table class="ext-table ext-stashg-tabs">
    <thead>
      <tr>
        <th>{{ t("stash_guide.have") }}</th>
        <th>{{ t("stash_guide.tab") }}</th>
        <th>{{ t("stash_guide.holds") }}</th>
        <th>{{ t("stash_guide.can_skip") }}</th>
        <th class="ext-table__num">{{ t("stash_guide.price") }}</th>
      </tr>
    </thead>
    <tbody>
      <template v-for="group in groups" :key="group.id">
        <tr v-if="group.title" class="ext-table__group">
          <th colspan="5">{{ group.title }}</th>
        </tr>
        <tr
          v-for="tab in group.tabs"
          :key="tab.id"
          :data-on="tab.id === advice?.next?.id && !advice.waiting"
        >
          <td>
            <ExtTick
              :on="state.owned.includes(tab.id)"
              :label="t('stash_guide.have_tab', [name(tab.name)])"
              @click="toggleOwnedTab(tab.id)"
            />
          </td>
          <th scope="row">
            {{ name(tab.name) }}
            <small>{{ otherName(tab.name) }}</small>
          </th>
          <template v-if="!tab.mechanic">
            <td>{{ say(tab.holds) }}</td>
            <td>{{ say(tab.skip) }}</td>
          </template>
          <td v-else colspan="2" />
          <td class="ext-table__num">{{ tab.points }}</td>
        </tr>
      </template>
    </tbody>
  </table>
  <ExtNote :text="t('stash_guide.sale')" />
</template>

<script lang="ts">
export default { name: "ExtStashBuy" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import {
  stashAdvice,
  type StashData,
  type StashTab,
} from "../../core/reference/stash";
import type { LocalizedText } from "../../core/waystone/types";
import { ExtNote, ExtTabs, ExtTick } from "../components";
import { useNames } from "../endgame/use-endgame-data";
import { useExtI18n } from "../i18n";
import { stashGuide as state, toggleOwnedTab } from "./stash-guide-store";

/** Qual aba comprar agora, pelo jeito de jogar e pelo que a pessoa já tem. */
const props = defineProps<{ data: StashData }>();
const { t } = useExtI18n();
const { say, name, english } = useNames();
/** O jogo pode estar em inglês com o app em português: mostra os dois. */
const otherName = (text: LocalizedText) =>
  say(text) === name(text) ? english(text) : say(text);

const styles = computed(() =>
  props.data.styles.map((style) => ({
    value: style.id,
    label: say(style.name),
  })),
);
const advice = computed(() => {
  const style = props.data.styles.find((s) => s.id === state.style);
  if (!style) return null;
  const { next, then, skip } = stashAdvice(props.data.tabs, style, state.owned);
  // Quem ainda não precisa de nenhuma vê a primeira como a próxima depois dessa fase.
  return style.wait && next
    ? { waiting: style.wait, next, then: [next, ...then], skip }
    : { waiting: undefined, next, then, skip };
});
const groups = computed(() => [
  {
    id: "main",
    title: "",
    tabs: props.data.tabs.filter((tab) => !tab.mechanic),
  },
  {
    id: "mechanic",
    title: t("stash_guide.mechanics"),
    tabs: props.data.tabs.filter((tab) => tab.mechanic),
  },
]);
const names = (tabs: readonly StashTab[]) =>
  tabs.map((tab) => name(tab.name)).join(", ");
</script>

<style scoped>
.ext-stashg-next {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
  gap: var(--ext-space-3) var(--ext-space-4);
  padding: var(--ext-pad-box);
  border: 1px solid
    color-mix(in srgb, var(--ext-verdict-run) 45%, var(--ext-line));
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-stashg-next > div {
  flex: 1 1 20rem;
}
.ext-stashg-next :is(h3, p, dl, dd) {
  margin: 0;
  line-height: 1.45;
}
.ext-stashg-next h3 {
  color: var(--ext-gold);
  font: normal var(--ext-text-hero) / 1.2 var(--ext-font-display);
}
.ext-stashg-next h3 small {
  color: var(--ext-ink);
  font: 1rem var(--ext-font-body);
}
.ext-stashg-next :is(span, dt) {
  color: var(--ext-muted);
}
.ext-stashg-next dl {
  display: grid;
  flex: 1 1 14rem;
  grid-template-columns: auto 1fr;
  align-content: start;
  gap: var(--ext-space-1) var(--ext-space-3);
}
.ext-stashg-hint {
  margin: 0;
  color: var(--ext-muted);
}
.ext-stashg-tabs tbody th small {
  display: block;
  color: var(--ext-muted);
  font-size: 0.8125rem;
  font-weight: 400;
}
</style>
