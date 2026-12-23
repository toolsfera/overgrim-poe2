<template>
  <ExtNote v-if="error" tone="bad">
    {{ t("reference.load_error", [error]) }}
  </ExtNote>
  <ExtNote v-else-if="!data" :text="t('reference.loading')" />
  <div v-else class="ext-poe1">
    <!-- À esquerda se lê; à direita se consulta. -->
    <div class="ext-poe1__story">
      <LoreText :text="text(data.intro)" />
      <h3 class="ext-poe1__heading">{{ t("lore.poe1.story") }}</h3>
      <!-- Linha do tempo: do que aconteceu primeiro ao mais perto do PoE 2. -->
      <ol class="ext-poe1__line">
        <li v-for="chapter in data.chapters" :key="chapter.id">
          <h4>{{ text(chapter.title) }}</h4>
          <LoreText :text="text(chapter.summary)" />
          <LoreText v-if="full" :text="text(chapter.details)" />
          <p v-if="chapter.link" class="ext-poe1__link">
            <ExtIcon name="link" />
            {{ text(chapter.link) }}
          </p>
        </li>
      </ol>
    </div>
    <aside>
      <section class="ext-poe1__essentials">
        <h3>{{ t("lore.poe1.essentials") }}</h3>
        <ol>
          <li v-for="(line, i) in data.essentials" :key="i">
            {{ text(line) }}
          </li>
        </ol>
      </section>
      <h3 class="ext-poe1__heading">{{ t("lore.poe1.people") }}</h3>
      <ul class="ext-poe1__people">
        <li v-for="person in data.people" :key="person.id">
          <div class="ext-poe1__crest">
            <LoreCrest :name="person.name" :act="0" />
          </div>
          <div>
            <strong>{{
              (gameLocale() === "pt" && person.namePt) || person.name
            }}</strong>
            <span class="ext-poe1__role">{{ text(person.role) }}</span>
            <LoreText :text="text(person.summary)" />
            <LoreText v-if="full" :text="text(person.details)" />
          </div>
        </li>
      </ul>
    </aside>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import type { Poe1Lore } from "../../core/lore/poe1";
import type { LocalizedText } from "../../core/waystone/types";
import { loadPoe1Lore } from "../../adapters/ext-data/load-crafting-data";
import { ExtIcon, ExtNote } from "../components";
import { gameLocale } from "../game-names";
import { localize, useExtI18n } from "../i18n";
import LoreCrest from "./LoreCrest.vue";
import LoreText from "./LoreText.vue";

/** O primeiro jogo para quem não jogou: o mínimo, a linha do tempo e quem é quem. */
defineProps<{ full: boolean }>();

const { t, locale } = useExtI18n();
const data = ref<Poe1Lore | null>(null);
const error = ref("");
loadPoe1Lore()
  .then((r) =>
    r.match(
      (value) => {
        data.value = value;
      },
      (e) => {
        error.value = e;
      },
    ),
  )
  .catch((e: unknown) => (error.value = String(e)));

const text = (v: LocalizedText) => localize(v, locale.value);
</script>

<style scoped>
.ext-poe1 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 27rem), 1fr));
  align-items: start;
  gap: var(--ext-space-4);
  margin-top: var(--ext-space-3);
}
.ext-poe1__essentials {
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-poe1 h3 {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-poe1__essentials ol {
  display: grid;
  gap: var(--ext-space-1);
  margin: var(--ext-space-2) 0 0;
  padding-left: 1.25rem;
  line-height: 1.5;
  list-style: decimal;
}
.ext-poe1 .ext-poe1__heading {
  margin-top: var(--ext-space-4);
}
.ext-poe1__line {
  margin: var(--ext-space-3) 0 0 0.375rem;
  padding: 0;
  border-left: 2px solid var(--ext-bronze);
  list-style: none;
}
.ext-poe1__line > li {
  position: relative;
  padding: 0 0 var(--ext-space-4) var(--ext-space-4);
}
.ext-poe1__line > li::before {
  position: absolute;
  top: 0.375rem;
  left: calc(-0.375rem - 1px);
  width: 0.75rem;
  height: 0.75rem;
  border: 2px solid var(--ext-bronze);
  border-radius: 50%;
  background: var(--ext-panel);
  content: "";
}
.ext-poe1__line h4 {
  margin: 0;
  font-family: var(--ext-font-display);
  font-size: 1.125rem;
  font-weight: normal;
}
.ext-poe1__link {
  margin: var(--ext-space-2) 0 0;
  color: var(--ext-gold);
  font-size: 0.8125rem;
}
.ext-poe1__link i {
  margin-right: var(--ext-space-1);
}
.ext-poe1__people {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 24rem), 1fr));
  gap: var(--ext-space-2);
  margin: var(--ext-space-2) 0 0;
  padding: 0;
  list-style: none;
}
.ext-poe1__people li {
  display: flex;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-poe1__crest {
  flex: none;
  width: 3rem;
}
.ext-poe1__people strong {
  font-family: var(--ext-font-display);
  font-size: 1rem;
  font-weight: normal;
}
.ext-poe1__role {
  display: block;
  color: var(--ext-gold);
  font-size: 0.8125rem;
}
</style>
