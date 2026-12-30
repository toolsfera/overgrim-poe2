<template>
  <AppTabs
    v-model="state.style"
    :label="t('stash_guide.style')"
    :tabs="styles"
  />
  <AppNextActionBanner
    v-if="advice"
    :eyebrow="t('stash_guide.next')"
    :title="
      advice.next && !advice.waiting
        ? name(advice.next.name)
        : t('stash_guide.none_now')
    "
    :note="
      advice.next && !advice.waiting
        ? t('stash_guide.points', [advice.next.points])
        : undefined
    "
  >
    <p v-if="advice.waiting">{{ say(advice.waiting) }}</p>
    <p v-else-if="advice.next">{{ say(advice.next.holds) }}</p>
    <p v-else>{{ t("stash_guide.enough") }}</p>
    <template v-if="advice.then.length || advice.skip.length" #side>
      <dl class="ext-stashg-then">
        <div v-if="advice.then.length">
          <dt>{{ t("stash_guide.then") }}</dt>
          <dd>{{ names(advice.then) }}</dd>
        </div>
        <div v-if="advice.skip.length">
          <dt>{{ t("stash_guide.skip") }}</dt>
          <dd>{{ names(advice.skip) }}</dd>
        </div>
      </dl>
    </template>
  </AppNextActionBanner>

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
          :data-on="tab.id === advice?.next?.id"
        >
          <td>
            <AppCompletionCheck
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
  <AppCallout :text="t('stash_guide.sale')" />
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
import {
  AppCallout,
  AppNextActionBanner,
  AppTabs,
  AppCompletionCheck,
} from "../components";
import { useNames } from "../endgame/use-endgame-data";
import { useExtI18n } from "../i18n";
import { stashGuide as state, toggleOwnedTab } from "./stash-guide-store";

/** Qual aba comprar agora, pelo jeito de jogar e pelo que a pessoa já tem. */
const props = defineProps<{ data: StashData }>();
const { t } = useExtI18n();
const { say, name } = useNames();
/** Com o jogo em outro idioma que não o do app, o que o nome quer dizer. */
const otherName = (text: LocalizedText) =>
  say(text) === name(text) ? "" : say(text);

const styles = computed(() =>
  props.data.styles.map((style) => ({
    value: style.id,
    label: say(style.name),
  })),
);
const advice = computed(() => {
  const style = props.data.styles.find((style) => style.id === state.style);

  if (!style) {
    return null;
  }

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
.ext-stashg-then {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-3) var(--ext-space-5);
  margin: 0;
}
.ext-stashg-then > div {
  max-width: 16rem;
}
.ext-stashg-then dt {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-stashg-then dd {
  margin: 0;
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
