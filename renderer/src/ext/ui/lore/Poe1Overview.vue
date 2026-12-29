<template>
  <ExtNote v-if="error" tone="bad">
    {{ t("reference.load_error", [error]) }}
  </ExtNote>
  <ExtNote v-else-if="!data" :text="t('reference.loading')" />
  <template v-else>
    <ExtNow
      :eyebrow="t('lore.poe1.essentials_hint')"
      :title="t('lore.poe1.essentials')"
    >
      <ol class="ext-poe1__essentials">
        <li v-for="(line, i) in data.essentials" :key="i">
          <b>{{ i + 1 }}</b>
          <span>{{ text(line) }}</span>
        </li>
      </ol>
    </ExtNow>
    <div class="ext-poe1">
      <!-- De um lado se lê; do outro se consulta. -->
      <div class="ext-poe1__cols">
        <section class="ext-part">
          <h4>{{ t("lore.poe1.story") }}</h4>
          <LoreText :text="text(data.intro)" />
          <!-- Do que aconteceu primeiro ao mais perto do PoE 2. -->
          <ol class="ext-poe1__line">
            <li v-for="chapter in data.chapters" :key="chapter.id">
              <h5>{{ text(chapter.title) }}</h5>
              <LoreText :text="text(chapter.summary)" />
              <LoreText v-if="full" :text="text(chapter.details)" />
              <p v-if="chapter.link" class="ext-poe1__link">
                <ExtIcon name="link" />
                {{ text(chapter.link) }}
              </p>
            </li>
          </ol>
        </section>
        <section class="ext-part" data-tone="soft">
          <h4>{{ t("lore.poe1.people") }}</h4>
          <ul class="ext-poe1__people">
            <li v-for="person in data.people" :key="person.id">
              <div class="ext-poe1__crest">
                <LoreCrest :name="person.name" :act="0" />
              </div>
              <div>
                <strong>{{
                  (gameLocale() === "pt" && person.namePt) || person.name
                }}</strong>
                <small>{{ text(person.role) }}</small>
                <LoreText :text="text(person.summary)" />
                <LoreText v-if="full" :text="text(person.details)" />
              </div>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </template>
</template>

<script setup lang="ts">
import { ref } from "vue";
import type { Poe1Lore } from "../../core/lore/poe1";
import type { LocalizedText } from "../../core/waystone/types";
import { loadPoe1Lore } from "../../adapters/ext-data/load-crafting-data";
import { ExtIcon, ExtNote, ExtNow } from "../components";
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
  container-type: inline-size;
  overflow: hidden;
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-poe1__cols {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}
.ext-poe1__essentials {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
  gap: var(--ext-space-4) var(--ext-space-5);
  width: 100%;
  margin: var(--ext-space-3) 0 0;
  padding: 0;
  list-style: none;
}
.ext-poe1__essentials b {
  display: block;
  color: var(--ext-gold);
  font: normal var(--ext-text-hero) / 1.2 var(--ext-font-display);
}
.ext-poe1__line,
.ext-poe1__people {
  display: grid;
  gap: var(--ext-space-4);
}
.ext-poe1__line > li {
  position: relative;
  padding-inline-start: var(--ext-space-5);
}
.ext-poe1__line > li::before {
  position: absolute;
  top: 0.45rem;
  left: 0;
  width: 0.5rem;
  height: 0.5rem;
  background: var(--ext-bronze);
  transform: rotate(45deg);
  content: "";
}
.ext-poe1 h5,
.ext-poe1 strong {
  margin: 0;
  color: var(--ext-ink);
  font: normal 1.0625rem/1.4 var(--ext-font-display);
}
.ext-poe1 small {
  margin-inline-start: var(--ext-space-2);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-poe1__link {
  margin-top: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-poe1__people li {
  display: flex;
  gap: var(--ext-space-3);
}
.ext-poe1__crest {
  flex: none;
  width: 2.75rem;
}
@container (min-width: 58rem) {
  .ext-poe1__cols {
    grid-template-columns: minmax(0, 1fr) minmax(20rem, 28%);
  }
}
</style>
