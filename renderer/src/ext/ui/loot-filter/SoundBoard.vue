<template>
  <ul class="ext-sounds">
    <li v-for="row in rows" :key="row.file">
      <strong>{{ row.name }}</strong>
      <SoundWave
        :sound="row"
        :type="row.type"
        :label="t('loot_filter.sounds.play', [row.name])"
      />
      <p>
        <img
          v-for="art in row.art"
          :key="art.name"
          :src="art.icon"
          :alt="art.name"
          :title="art.name"
        />
        <small>{{ row.what }}</small>
      </p>
    </li>
  </ul>
</template>

<script lang="ts">
export default { name: "ExtSoundBoard" };

const EXAMPLES = 4;
const NAMES = 2;
</script>

<script setup lang="ts">
import { computed } from "vue";
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import {
  localizedBaseName,
  sampleBaseOfClass,
} from "../../adapters/ee2-data/weapon-class";
import { soundBoard } from "../../core/loot-filter/sound-board";
import { useExtI18n } from "../i18n";
import { generated } from "./loot-filter-store";
import SoundWave from "./SoundWave.vue";
import { useTierLabel } from "./tier-label";

/** Os sons do Overgrim que este filtro toca: o nome, a onda e o que dispara cada um. */
const { t } = useExtI18n();
const label = useTierLabel();

const rows = computed(() =>
  (generated.value ? soundBoard(generated.value.doc) : []).map((sound) => {
    // Regra por classe não diz o item: vale o que ela exige ("Pedras-guia, nível 15").
    const bases = [
      ...new Set(
        sound.tiers.flatMap(({ bases, classes }) =>
          bases.length ? bases : (sampleBaseOfClass(classes[0] ?? "") ?? []),
        ),
      ),
    ];
    const names = [
      ...new Set(
        sound.tiers.map((tier) => {
          const { sample, text } = label(tier);
          return tier.bases.length ? sample : text;
        }),
      ),
    ];
    const rest = names.length - NAMES;
    const shown = names.slice(0, NAMES).join("; ");
    return {
      ...sound,
      name: t(`loot_filter.sounds.names.${sound.file.replace(/\.mp3$/, "")}`),
      art: bases
        .flatMap((base) => {
          const icon = itemIcon(base);
          return icon ? [{ icon, name: localizedBaseName(base) }] : [];
        })
        .slice(0, EXAMPLES),
      what: rest > 0 ? t("loot_filter.sounds.more", { shown, n: rest }) : shown,
    };
  }),
);
</script>

<style scoped>
.ext-sounds {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-sounds > li {
  display: grid;
  align-content: start;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-row);
  border-radius: var(--ext-radius);
  background: var(--ext-cell);
}
.ext-sounds strong {
  color: var(--ext-gold);
  font-weight: normal;
}
.ext-sounds p {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1);
  margin: 0;
}
.ext-sounds img {
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
}
.ext-sounds small {
  flex-basis: 100%;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
</style>
