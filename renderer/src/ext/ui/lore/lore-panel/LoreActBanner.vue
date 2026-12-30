<template>
  <AppNextActionBanner
    :eyebrow="t(hereNow ? 'lore.you_are_here' : 'lore.in_short')"
    :title="text(act.title)"
  >
    <p v-if="act.act === 1" class="ext-lore__intro">
      {{ text(intro) }}
    </p>
    <!-- Lado a lado quando cabe: o resumo de um lado, a história inteira do outro. -->
    <div class="ext-lore__summary">
      <LoreText class="ext-lore__lead" :text="text(act.summary)" />
      <LoreText v-if="full && act.details" :text="text(act.details)" />
    </div>
    <template v-if="hereNow" #side>
      <div class="ext-lore__here">
        <LorePortrait
          :id="hereNow.id"
          class="ext-lore__portrait"
          :name="hereNow.shown"
          :image="hereNow.image"
        />
        <div>
          <small>{{ t("lore.here") }}</small>
          <strong>{{ hereNow.shown }}</strong>
          <span>{{ text(hereNow.role) }}</span>
        </div>
      </div>
    </template>
  </AppNextActionBanner>
</template>

<script setup lang="ts">
import type { LocalizedText } from "../../../core/waystone/types";
import { AppNextActionBanner } from "../../components";
import { localize, useExtI18n } from "../../i18n";
import LorePortrait from "../LorePortrait.vue";
import LoreText from "../LoreText.vue";
import type { LoreAct, LoreCharacter } from "./use-lore-acts";

/** O resumo do ato e, quando há, quem está na área em que o personagem está. */
defineProps<{
  act: LoreAct;
  /** A abertura da campanha: só aparece no primeiro ato. */
  intro: LocalizedText;
  full: boolean;
  hereNow?: LoreCharacter;
}>();

const { t, locale } = useExtI18n();
const text = (text: LocalizedText) => localize(text, locale.value);
</script>

<style src="./lore-shared.css" scoped></style>
<style scoped>
.ext-lore__intro {
  color: var(--ext-muted);
  font-style: italic;
}
.ext-lore__summary {
  display: grid;
  gap: var(--ext-space-2) calc(2 * var(--ext-space-5));
  width: 100%;
}
@container (min-width: 64rem) {
  .ext-lore__summary:has(> :nth-child(2)) {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  }
}
.ext-lore__lead {
  font-size: var(--ext-text-box);
}
.ext-lore__here {
  display: flex;
  gap: var(--ext-space-4);
  max-width: 26rem;
}
.ext-lore__here > div {
  display: grid;
  align-content: center;
  gap: var(--ext-space-1);
}
.ext-lore__here strong {
  color: var(--ext-ink);
  font: normal var(--ext-text-title) / 1.3 var(--ext-font-display);
}
.ext-lore__here small::first-letter {
  text-transform: uppercase;
}
.ext-lore__here .ext-lore__portrait {
  width: 7rem;
}
</style>
