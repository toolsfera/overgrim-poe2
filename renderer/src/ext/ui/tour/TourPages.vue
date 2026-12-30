<template>
  <nav class="ext-tpages" :aria-label="t('tour.pages')">
    <section
      v-for="chapter in chapters"
      :key="chapter.id"
      :data-on="chapter.pages.some(({ at }) => at === current) || undefined"
    >
      <h3>{{ t(`tour.chapter.${chapter.id}`) }}</h3>
      <div>
        <button
          v-for="{ step, at, image } in chapter.pages"
          :key="step.id"
          type="button"
          :aria-current="at === current ? 'step' : undefined"
          :data-seen="at < current || undefined"
          :title="t(`tour.step.${step.id}.title`)"
          :aria-label="t(`tour.step.${step.id}.title`)"
          @click="emit('go', at)"
        >
          <img v-if="image" :src="image" alt="" />
          <AppIcon v-else :name="step.icon ?? 'dot'" />
        </button>
      </div>
    </section>
  </nav>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { AppIcon } from "../components";
import { widgetImage } from "../dock/widget-icons";
import { useExtI18n } from "../i18n";
import { TOUR_CHAPTERS, type TourStep } from "./tour-steps";

/** Todas as etapas do tour, por assunto: um clique vai direto para a que a pessoa quer rever. */
const props = defineProps<{ steps: readonly TourStep[]; current: number }>();
const emit = defineEmits<{ (event: "go", index: number): void }>();
const { t } = useExtI18n();

const chapters = computed(() => {
  const pages = props.steps.map((step, index) => {
    const type = step.opens ?? step.art;
    return { step, at: index, image: type && widgetImage(type) };
  });
  return TOUR_CHAPTERS.map((id) => ({
    id,
    pages: pages.filter(({ step }) => step.chapter === id),
  })).filter((chapter) => chapter.pages.length);
});
</script>

<style scoped>
.ext-tpages {
  position: absolute;
  bottom: var(--ext-space-3);
  left: 50%;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--ext-space-2) var(--ext-space-3);
  box-sizing: border-box;
  width: max-content;
  /* Dos lados, o lugar dos botões do canto de baixo. */
  max-width: calc(100vw - 17rem);
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-edge);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  transform: translateX(-50%);
}
.ext-tpages h3 {
  margin: 0 0 var(--ext-space-1);
  color: var(--ext-muted);
  font: normal var(--ext-text-sm) var(--ext-font-display);
}
.ext-tpages [data-on] h3 {
  color: var(--ext-gold);
}
.ext-tpages section > div {
  display: flex;
  gap: var(--ext-space-1);
}
.ext-tpages button {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  color: var(--ext-ink);
}
.ext-tpages img {
  width: 1.75rem;
  height: 1.75rem;
}
/* As que ainda vêm recuam; as vistas ficam acesas. */
.ext-tpages button:not([data-seen], [aria-current], :hover) > * {
  opacity: 0.5;
}
.ext-tpages button:hover {
  border-color: var(--ext-edge-on);
}
.ext-tpages [aria-current] {
  border-color: var(--ext-gold);
  background: var(--ext-selected);
  color: var(--ext-gold);
}
</style>
