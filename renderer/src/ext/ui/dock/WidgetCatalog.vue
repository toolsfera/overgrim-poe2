<template>
  <section class="ext-catalog">
    <ExtBanner
      compact
      art="lookup"
      tag="h3"
      :title="t('widget_menu.add')"
      :intro="t('widget_menu.add_intro')"
    />
    <div class="ext-catalog__groups">
      <section
        v-for="group in groups"
        :key="group.category"
        class="ext-catalog__group"
      >
        <h4 class="ext-catalog__name">
          {{ t(`widget_menu.categories.${group.category}`) }}
        </h4>
        <button
          v-for="entry in group.items"
          :key="entry.type"
          type="button"
          class="ext-catalog__entry"
          @click="emit('pick', entry.type)"
        >
          <ExtSlot
            size="2.5rem"
            :image="widgetImage(entry.type)"
            :icon="WIDGET_TYPE_ICONS[entry.type] ?? 'windows'"
          />
          <span class="ext-catalog__text">
            <span class="ext-catalog__title">
              {{ entry.name }}
              <ExtIcon
                name="check"
                v-if="entry.present"
                class="ext-catalog__present"
                :title="t('widget_menu.present')"
                role="img"
                :aria-label="t('widget_menu.present')"
              />
            </span>
            <span v-if="about(entry.type)" class="ext-catalog__about">{{
              about(entry.type)
            }}</span>
          </span>
        </button>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { ExtBanner, ExtIcon, ExtSlot } from "../components";
import { extKey, useExtI18n } from "../i18n";
import { groupByCategory } from "./widget-categories";
import { WIDGET_TYPE_ICONS, widgetImage } from "./widget-icons";

/** Catálogo do menu: o que cada widget faz, por categoria, e quais já estão no menu. */
const props = defineProps<{
  entries: ReadonlyArray<{ type: string; name: string; present: boolean }>;
}>();
const emit = defineEmits<{ (e: "pick", type: string): void }>();

const { t } = useExtI18n();
const { te } = useI18n({ useScope: "global" });
const groups = computed(() => groupByCategory(props.entries, (e) => e.type));

/** Tipo novo do upstream ainda sem descrição: fica só o nome. */
function about(type: string): string {
  const key = `widget_menu.about.${type}`;
  return te(extKey(key)) ? t(key) : "";
}
</script>

<style scoped>
.ext-catalog {
  padding: var(--ext-space-3);
}
/* Colunas que se completam: categoria curta não deixa um buraco embaixo. */
.ext-catalog__groups {
  columns: 13.5rem 3;
  column-gap: var(--ext-space-4);
  margin-top: var(--ext-space-3);
}
.ext-catalog__group {
  break-inside: avoid;
  margin-bottom: var(--ext-space-3);
}
.ext-catalog__name {
  margin: 0 0 var(--ext-space-1);
  padding-bottom: 2px;
  border-bottom: 1px solid var(--ext-bronze);
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
  font-size: var(--ext-text-md);
  font-weight: normal;
}
.ext-catalog__entry {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  width: 100%;
  padding: var(--ext-space-1);
  border-radius: var(--ext-radius);
  text-align: left;
}
.ext-catalog__entry:hover {
  background: var(--ext-hover);
}
.ext-catalog__text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  line-height: 1.2;
}
.ext-catalog__title {
  color: var(--ext-ink);
  font-family: var(--ext-font-display);
  font-size: var(--ext-text-md);
}
.ext-catalog__entry:hover .ext-catalog__title {
  color: var(--ext-gold);
}
.ext-catalog__present {
  margin-left: var(--ext-space-1);
  color: var(--ext-verdict-run);
  font-size: var(--ext-text-xs);
}
.ext-catalog__about {
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}
</style>
