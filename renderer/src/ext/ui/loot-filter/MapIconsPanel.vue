<template>
  <div class="ext-mapicons">
    <div
      class="ext-mapicons__subjects"
      role="group"
      :aria-label="t('loot_filter.map_icons.pick_subject')"
    >
      <button
        v-for="row in rows"
        :key="row.subject"
        type="button"
        class="ext-chip"
        :aria-pressed="row.subject === subject"
        @click="subject = row.subject"
      >
        <span class="ext-mapicons__map"
          ><MapGlyph :icon="row.icon" :zoom="1.4"
        /></span>
        <img v-if="row.art" :src="row.art" alt="" />
        <span>{{ row.name }}</span>
      </button>
    </div>

    <div class="ext-mapicons__shape">
      <p>
        {{ t("loot_filter.map_icons.shape_of", [nameOf(subject)]) }}
        <small v-if="twins">{{
          t("loot_filter.map_icons.same", [twins])
        }}</small>
      </p>
      <div
        class="ext-mapicons__choices"
        role="group"
        :aria-label="t('loot_filter.map_icons.shape_of', [nameOf(subject)])"
      >
        <button
          v-for="shape in MINIMAP_SHAPES"
          :key="shape"
          type="button"
          class="ext-chip"
          :aria-pressed="shape === mapShapeOf(subject)"
          :aria-label="t(`loot_filter_tabs.shapes.${shape}`)"
          :title="t(`loot_filter_tabs.shapes.${shape}`)"
          @click="setMapShape(subject, shape)"
        >
          <MapGlyph :icon="{ ...markOf(subject), shape }" :zoom="1.4" />
        </button>
      </div>
    </div>
    <p class="ext-mapicons__note">{{ t("loot_filter.map_icons.limits") }}</p>
  </div>
</template>

<script lang="ts">
export default { name: "ExtMapIconsPanel" };

/** Um item que todo mundo reconhece de cada assunto. */
const ART: Record<MapSubject, string> = {
  currency: "Divine Orb",
  essence: "Greater Essence of the Body",
  omen: "Omen of Whittling",
  emotion: "Concentrated Liquid Isolation",
  rune: "Greater Iron Rune",
  fragment: "Breachstone",
  waystone: "Waystone (Tier 15)",
  unique: "Headhunter",
  gem: "Uncut Skill Gem",
  jewel: "Ruby",
  gear: "Vile Robe",
  gold: "Gold",
};
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import { itemIcon, uniqueIcon } from "../../adapters/ee2-data/crafting-text";
import {
  MAP_SUBJECTS,
  MINIMAP_SHAPES,
  subjectMarks,
  type MapSubject,
} from "../../core/loot-filter/map-icons";
import type { FilterMinimapIcon } from "../../core/loot-filter/types";
import { useExtI18n } from "../i18n";
import { generated, mapShapeOf, setMapShape } from "./loot-filter-store";
import MapGlyph from "./MapGlyph.vue";

/** A forma de cada assunto no mapa: escolhe o assunto em cima e a forma dele embaixo. */
const { t } = useExtI18n();
const subject = ref<MapSubject>("currency");
const nameOf = (id: MapSubject) => t(`loot_filter.map_icons.subjects.${id}`);

const marks = computed(() =>
  generated.value ? subjectMarks(generated.value.doc) : new Map(),
);
/** Cor e tamanho mais comuns do assunto neste filtro. */
const markOf = (id: MapSubject): FilterMinimapIcon => ({
  size: 0,
  color: marks.value.get(id) ?? "White",
  shape: mapShapeOf(id),
});
const rows = computed(() =>
  MAP_SUBJECTS.map((id) => ({
    subject: id,
    name: nameOf(id),
    icon: markOf(id),
    art: id === "unique" ? uniqueIcon(ART[id]) : itemIcon(ART[id]),
  })),
);
/** Outro assunto com a mesma forma: no mapa, só a cor separa os dois. */
const twins = computed(() =>
  MAP_SUBJECTS.filter(
    (id) =>
      id !== subject.value && mapShapeOf(id) === mapShapeOf(subject.value),
  )
    .map(nameOf)
    .join(", "),
);
</script>

<style scoped>
.ext-mapicons {
  display: grid;
  gap: var(--ext-space-3);
}
.ext-mapicons__subjects {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 12rem), 1fr));
  gap: var(--ext-space-2);
}
/* O fundo do mapa do jogo, para ver a marca como ela aparece lá. */
.ext-mapicons__map {
  display: grid;
  flex: none;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: var(--ext-radius);
  background: radial-gradient(circle, #2b3440, #12161b);
}
.ext-mapicons__shape {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-mapicons p {
  margin: 0;
}
.ext-mapicons__choices {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-1);
}
.ext-mapicons__choices .ext-chip {
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  background: radial-gradient(circle, #2b3440, #12161b);
}
.ext-mapicons :is(small, .ext-mapicons__note) {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
</style>
