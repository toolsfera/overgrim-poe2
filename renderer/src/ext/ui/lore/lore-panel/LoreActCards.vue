<template>
  <section
    v-for="group in act.groups"
    :key="group.kind"
    class="ext-lore__group"
  >
    <h3>
      {{ group.kind === "boss" ? t("lore.bosses") : t("lore.characters") }}
      <small>{{ t("lore.in_act", [group.list.length]) }}</small>
    </h3>
    <ul class="ext-lore__cards" :data-full="full || undefined">
      <li
        v-for="c in group.list"
        :key="c.id"
        :ref="(el) => emit('card', c.id, el)"
        class="ext-lore__card"
        :data-here="c.here || undefined"
      >
        <LorePortrait
          :id="c.id"
          class="ext-lore__portrait"
          :name="c.shown"
          :image="c.image"
        />
        <div class="ext-lore__body">
          <h4>
            {{ c.shown }}
            <AppBadge
              v-if="c.here"
              tone="gold"
              icon="pin"
              :label="t('lore.here')"
            />
            <AppBadge
              v-if="c.status === 'draft'"
              tone="warn"
              :label="t('lore.draft')"
              :hint="t('lore.draft_note')"
            />
          </h4>
          <p class="ext-lore__role">
            {{ text(c.role) }}
          </p>
          <LoreText :text="text(c.summary)" />
          <LoreText v-if="full && c.details" :text="text(c.details)" />
          <footer>
            <small v-if="c.areaName">
              <AppIcon name="pin" /> {{ c.areaName }}
            </small>
            <a
              :href="c.wiki"
              target="_blank"
              rel="noopener"
              :title="t('lore.wiki')"
              :aria-label="t('lore.wiki_of', [c.shown])"
              >Wiki <AppIcon name="external"
            /></a>
          </footer>
        </div>
      </li>
    </ul>
  </section>

  <section v-if="act.places.length" class="ext-lore__group">
    <h3>
      {{ t("lore.places") }}
      <small>{{ t("lore.in_act", [act.places.length]) }}</small>
    </h3>
    <ul class="ext-lore__cards" :data-full="full || undefined">
      <li
        v-for="place in act.places"
        :key="place.area"
        class="ext-lore__card ext-lore__body"
        :data-here="place.here || undefined"
      >
        <h4>
          {{ place.name }}
          <AppBadge
            v-if="place.here"
            tone="gold"
            icon="pin"
            :label="t('lore.you_are_here')"
          />
        </h4>
        <LoreText
          :text="full ? text(place.text) : text(place.summary ?? place.text)"
        />
      </li>
    </ul>
  </section>
  <!-- Quem falta vira uma linha só, sem cartão vazio. -->
  <p v-if="act.locked" class="ext-lore__left">
    <AppIcon name="lock" />
    <span>{{
      act.nextArea
        ? t("lore.left_area", [act.locked, act.nextArea])
        : t("lore.left", [act.locked])
    }}</span>
    <button type="button" class="ext-link" @click="emit('ask')">
      {{ t("lore.already_passed") }}
    </button>
  </p>
</template>

<script setup lang="ts">
import type { ComponentPublicInstance } from "vue";
import type { LocalizedText } from "../../../core/waystone/types";
import { AppBadge, AppIcon } from "../../components";
import { localize, useExtI18n } from "../../i18n";
import LorePortrait from "../LorePortrait.vue";
import LoreText from "../LoreText.vue";
import type { LoreAct } from "./use-lore-acts";

/** Os cartões do ato: personagens, chefes, lugares e quantos ainda faltam encontrar. */
defineProps<{ act: LoreAct; full: boolean }>();
const emit = defineEmits<{
  /** O usuário diz que já passou deste ato. */
  ask: [];
  card: [id: string, el: Element | ComponentPublicInstance | null];
}>();

const { t, locale } = useExtI18n();
const text = (text: LocalizedText) => localize(text, locale.value);
</script>

<style src="./lore-shared.css" scoped></style>
<style scoped>
.ext-lore__group {
  display: grid;
  gap: var(--ext-space-3);
  margin-top: var(--ext-space-3);
}
.ext-lore__group > h3 {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-3);
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-hero) / 1.2 var(--ext-font-display);
}
.ext-lore__group > h3 small {
  font-family: var(--ext-font-body);
}
.ext-lore__cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 28rem), 1fr));
  gap: var(--ext-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
/* Texto comprido pede linha comprida: menos cartões por fileira. */
.ext-lore__cards[data-full] {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 38rem), 1fr));
}
.ext-lore__card {
  display: flex;
  gap: var(--ext-space-4);
  padding: var(--ext-space-4);
  border: 1px solid transparent;
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-lore__card[data-here] {
  border-color: var(--ext-gold);
}
.ext-lore__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--ext-space-1);
  min-width: 0;
}
.ext-lore__body h4 {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-3);
  margin: 0;
  color: var(--ext-ink);
  font: normal var(--ext-text-title) / 1.25 var(--ext-font-display);
}
.ext-lore__role {
  margin: 0;
  color: var(--ext-gold);
  font-size: var(--ext-text-md);
}
.ext-lore__role small {
  margin-inline-start: var(--ext-space-2);
}
/* Onde se encontra e a wiki ficam no pé, na mesma altura em todos da fileira. */
.ext-lore__body > footer {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--ext-space-3);
  margin-top: auto;
  padding-top: var(--ext-space-2);
}
.ext-lore__body > footer a {
  margin-inline-start: auto;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  white-space: nowrap;
}
.ext-lore__body > footer a:hover {
  color: var(--ext-gold);
}
.ext-lore__left {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--ext-space-1) var(--ext-space-2);
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
</style>
