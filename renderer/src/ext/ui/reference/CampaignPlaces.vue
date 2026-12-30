<template>
  <div class="ext-places">
    <div
      v-for="place in places"
      :key="place.chip.key"
      class="ext-places__place"
      :data-wide="Boolean(place.reward) || undefined"
    >
      <SightChipButton :chip="place.chip" :label="place.chip.name" editable />
      <template v-if="place.reward">
        <span
          v-for="(line, i) in place.reward.stats"
          :key="`s${i}`"
          class="ext-places__gain"
          >{{ line.text
          }}<small v-if="!line.translated">{{
            t("crafting.mods.untranslated")
          }}</small></span
        >
        <template v-if="place.reward.options.length">
          <small>{{ t("reference.campaign.choose") }}</small>
          <ul>
            <li v-for="(option, i) in place.reward.options" :key="`o${i}`">
              <span class="ext-places__gain"
                >{{ option.text
                }}<small v-if="!option.translated">{{
                  t("crafting.mods.untranslated")
                }}</small></span
              >
            </li>
          </ul>
        </template>
      </template>
    </div>
  </div>
</template>

<script lang="ts">
export default { name: "ExtCampaignPlaces" };
</script>

<script setup lang="ts">
import SightChipButton from "../area/SightChipButton.vue";
import { useExtI18n } from "../i18n";
import type { AreaRow } from "./campaign-areas";

/** O que há numa área: o que dá bônus permanente ocupa a linha, com o bônus ao lado. */
defineProps<{ places: AreaRow["places"] }>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-places {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
/* Cada lugar é um botão: um clique marca como feito. */
.ext-places :deep(.ext-sight) {
  padding: 0 var(--ext-space-2) 0 var(--ext-space-1);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-places :deep(.ext-sight:hover) {
  border-color: var(--ext-edge-on);
}
.ext-places :deep(.ext-sight[data-state="done"]) {
  border-color: color-mix(in srgb, var(--ext-verdict-run) 45%, transparent);
}
.ext-places__place {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-3);
  min-width: 0;
}
.ext-places__place[data-wide] {
  flex-basis: 100%;
}
.ext-places small {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-places__gain {
  color: color-mix(in srgb, var(--ext-gold) 72%, var(--ext-ink));
}
.ext-places__gain small {
  margin-inline-start: var(--ext-space-1);
}
/* As opções alinham com o nome do lugar, depois do ícone. */
.ext-places ul {
  display: grid;
  flex-basis: 100%;
  gap: var(--ext-space-1);
  margin: 0;
  --sight-art: 2.125rem;
  padding: 0 0 0 var(--sight-art);
  list-style: none;
}
</style>
