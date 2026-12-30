<template>
  <AppTopicBand v-if="recent.length" :title="t('lookup.recent')">
    <div class="ext-look__chips">
      <button
        v-for="row in recent"
        :key="`${row.kind}:${row.id}`"
        type="button"
        class="ext-look__thing"
        @click="emit('search', row.label)"
      >
        <img v-if="row.icon" :src="row.icon" alt="" />
        {{ row.label }}
      </button>
    </div>
  </AppTopicBand>
  <AppTopicBand
    v-if="fromBuild.length"
    :title="t('lookup.from_build')"
    :note="t('lookup.from_build_note')"
  >
    <div class="ext-look__chips">
      <button
        v-for="row in fromBuild"
        :key="`${row.kind}:${row.id}`"
        type="button"
        class="ext-look__thing"
        @click="emit('search', row.label)"
      >
        <img v-if="row.icon" :src="row.icon" alt="" />
        {{ row.label }}
      </button>
    </div>
  </AppTopicBand>
  <AppTopicBand :title="t('lookup.try')" :note="t('lookup.try_note')">
    <div class="ext-look__examples">
      <AppButton
        v-for="example in EXAMPLES"
        :key="example"
        icon="search"
        :label="t(`lookup.example.${example}`)"
        @click="emit('search', t(`lookup.example.${example}`))"
      />
    </div>
  </AppTopicBand>
  <AppTopicBand v-if="openWidget" :title="t('lookup.guides')">
    <div class="ext-look__guides">
      <button
        v-for="guide in guides"
        :key="guide.widget"
        type="button"
        class="ext-look__guide"
        :style="{ '--art': `var(--ext-banner-${guide.art})` }"
        @click="openWidget?.(guide.widget)"
      >
        <AppItemSlot size="3rem" :image="guide.image" icon="book" />
        <span>
          {{ guide.label }}
          <small>{{ t("lookup.count", [guide.count]) }}</small>
        </span>
      </button>
    </div>
  </AppTopicBand>
</template>

<script setup lang="ts">
import { AppButton, AppItemSlot, AppTopicBand } from "../components";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";
import type { LookupGuide } from "./use-lookup-home";
import type { LookupRow } from "./use-lookup-index";

/** Nada digitado: de onde partir, em vez de uma caixa vazia. */
defineProps<{
  recent: LookupRow[];
  fromBuild: LookupRow[];
  guides: LookupGuide[];
}>();
const emit = defineEmits<{ (event: "search", query: string): void }>();

const EXAMPLES = ["mod", "gem", "area", "effect"] as const;

const { t } = useExtI18n();
const openWidget = useOpenWidget();
</script>

<style scoped>
.ext-look__chips {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr));
  gap: var(--ext-space-2);
}
.ext-look__thing {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-space-2) var(--ext-space-3);
  border-radius: var(--ext-radius);
  background: var(--ext-cell);
  color: var(--ext-ink);
  text-align: start;
}
.ext-look__thing:hover {
  background: var(--ext-hover);
}
.ext-look__thing img {
  flex: none;
  width: 2rem;
  height: 2rem;
  object-fit: contain;
}
.ext-look__examples {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
.ext-look__guides {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
  gap: var(--ext-space-3);
}
/* Cada guia mostra a pintura da janela dele. */
.ext-look__guide {
  position: relative;
  isolation: isolate;
  display: flex;
  min-height: 6.5rem;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-space-3);
  border: 1px solid transparent;
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  text-align: start;
  overflow: hidden;
}
.ext-look__guide:hover {
  border-color: var(--ext-gold);
  color: var(--ext-gold);
}
.ext-look__guide::before {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--art) right center / cover no-repeat;
  mask-image: linear-gradient(to right, transparent 20%, #000 75%);
  opacity: 0.75;
  content: "";
}
.ext-look__guide > span:last-child {
  display: grid;
  font: normal 1.125rem/1.35 var(--ext-font-display);
}
.ext-look__guide small {
  color: var(--ext-muted);
  font: var(--ext-text-sm) var(--ext-font-body);
}
</style>
