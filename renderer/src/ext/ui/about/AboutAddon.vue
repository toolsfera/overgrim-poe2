<template>
  <div class="ext-about">
    <p class="ext-about__disclaimer">{{ t("about.disclaimer") }}</p>
    <p class="ext-about__muted">{{ t("about.data_rights") }}</p>

    <GameDataStatus />

    <h3 class="ext-about__title">{{ t("about.sources") }}</h3>
    <p class="ext-about__muted">{{ t("about.sources_intro") }}</p>
    <p v-if="error" class="ext-about__error">{{ error }}</p>
    <template v-else-if="data">
      <ul class="ext-list ext-about__list">
        <li v-for="s in data.sources" :key="s.id">
          <a class="ext-link" :href="s.url" target="_blank" rel="noopener">{{
            s.name
          }}</a>
          <span class="ext-about__license">{{ s.license ?? "" }}</span>
          <span class="ext-about__feeds">{{ localize(s.feeds, locale) }}</span>
        </li>
      </ul>
      <p class="ext-about__muted">
        {{ t("about.reviewed_at", [reviewedAt]) }}
      </p>
    </template>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from "vue";
import type { DataSources } from "../../core/about/sources";
import { loadDataSources } from "../../adapters/ext-data/load-crafting-data";
import GameDataStatus from "../game-data/GameDataStatus.vue";
import { localize, useExtI18n } from "../i18n";

/**
 * Aviso de que o addon não é da GGG e a lista de fontes, com link, do que o
 * addon usa. A lista vem de `public/ext-data/about/sources.json`.
 */
export default defineComponent({
  name: "ExtAboutAddon",
  components: { GameDataStatus },
  setup() {
    const { t, locale } = useExtI18n();
    const data = ref<DataSources | null>(null);
    const error = ref<string | null>(null);
    loadDataSources()
      .then((result) =>
        result.match(
          (value) => (data.value = value),
          (reason) => (error.value = reason),
        ),
      )
      .catch((failure: unknown) => (error.value = String(failure)));

    const reviewedAt = computed(() => {
      if (!data.value) {
        return "";
      }

      const [year, month, day] = data.value.reviewedAt.split("-").map(Number);
      return new Date(year, month - 1, day).toLocaleDateString(
        locale.value === "pt" ? "pt-BR" : "en-US",
        { day: "numeric", month: "long", year: "numeric" },
      );
    });
    return { t, locale, data, error, reviewedAt, localize };
  },
});
</script>

<style scoped>
.ext-about__disclaimer {
  margin: 0 0 var(--ext-space-1);
  color: var(--ext-ink);
}
.ext-about__title {
  margin: var(--ext-space-3) 0 var(--ext-space-1);
  color: var(--ext-gold);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-about__muted {
  margin: var(--ext-space-1) 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-about__error {
  color: var(--ext-verdict-skip);
}
.ext-about__list {
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-about__list li {
  display: grid;
  grid-template-columns: 16rem 3rem minmax(0, 1fr);
  gap: var(--ext-space-2);
  align-items: baseline;
  padding: var(--ext-space-1) var(--ext-space-2);
}
.ext-about__license {
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-about__feeds {
  color: var(--ext-ink);
  font-size: 0.875rem;
}
</style>
