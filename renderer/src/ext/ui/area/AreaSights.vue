<template>
  <div
    v-if="chips.length || deaths || (editable && act) || $slots.actions"
    class="ext-sights"
  >
    <SightChipButton
      v-for="chip in chips"
      :key="chip.key"
      :chip="chip"
      :label="named.has(chip.key) ? chip.shortName : ''"
      :editable="editable"
    />
    <button
      v-if="editable && act && openWidget"
      type="button"
      class="ext-sights__guide"
      :title="t('area_card.guide', [act])"
      :aria-label="t('area_card.guide', [act])"
      @click="openAct"
    >
      <AppIcon name="globe" />
    </button>
    <div v-if="deaths || $slots.actions" class="ext-sights__end">
      <span
        v-if="deaths"
        class="ext-sights__deaths"
        :title="t('area_card.deaths_hint')"
        >{{ t("area_card.deaths", { n: deaths }, deaths) }}</span
      >
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup lang="ts">
import AppIcon from "../components/ui/AppIcon.vue";
import { computed, shallowRef, watchEffect } from "vue";
import { loadCampaign } from "../../adapters/ext-data/load-crafting-data";
import { findArea, type CampaignData } from "../../core/reference/areas";
import {
  fightsFirst,
  sightAreaId,
  sightRows,
} from "../../core/reference/area-sights";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";
import { campaignLive, sightState } from "../reference/campaign-live";
import { campaignState } from "../reference/campaign-store";
import { shownChips, sightChip } from "./sight-chips";
import SightChipButton from "./SightChipButton.vue";
import { areaSights, loadSights } from "./sights-store";

/**
 * O chefe, os baús e o que mais o jogo marca na área de agora, numa linha do painel de
 * experiência. O chefe sai do log do jogo; o baú, que o jogo não registra, se marca com um clique.
 */
const props = withDefaults(
  defineProps<{
    /** Overlay aberto: dá para marcar com o mouse. */
    editable: boolean;
    /** Quanto espaço há para os ícones e nomes, em rem. */
    room?: number;
  }>(),
  { room: 24 },
);
const { t, locale } = useExtI18n();

const data = shallowRef<CampaignData | null>(null);
Promise.all([loadCampaign(), loadSights()])
  .then(([campaign]) => (data.value = campaign.unwrapOr(null)))
  .catch(() => undefined);

const areaId = computed(
  () =>
    data.value && sightAreaId(data.value, areaSights.value, campaignLive.zone),
);
/** O ato de agora, também na cidade e nas batalhas da liga. */
const act = computed(
  () =>
    (data.value && findArea(data.value, campaignLive.zone)?.act) ||
    areaSights.value.get(areaId.value ?? "")?.act,
);
const openWidget = useOpenWidget();

function openAct() {
  if (!act.value) {
    return;
  }

  campaignState.query = "";
  campaignState.focusAct = act.value;
  openWidget?.("ext-campaign");
}

const deaths = computed(() =>
  areaId.value ? (campaignLive.deaths[campaignLive.zone] ?? 0) : 0,
);
const chips = computed(() => {
  const id = areaId.value;

  if (!id) {
    return [];
  }

  return fightsFirst(
    sightRows(
      id,
      areaSights.value.get(id)?.sights ?? [],
      data.value?.rewards ?? [],
      sightState,
    ),
  ).map((row) => sightChip(row, t, locale.value));
});
/** Medidas da faixa em rem: um ícone com a folga dele e cada letra do nome. */
const ICON_REM = 2.25;
const LETTER_REM = 0.47;
/**
 * Os chefes e raros que faltam têm o nome escrito, inteiro, enquanto couber; o resto é ícone com dica.
 * Um nome cortado pela metade não ajuda ninguém a achar o chefe.
 */
const named = computed(() => {
  let left = props.room - chips.value.length * ICON_REM;
  const keys = new Set<string>();

  for (const { key, fight, state, shortName } of chips.value) {
    const width = 0.5 + shortName.length * LETTER_REM;

    if (!fight || state !== "open" || width > left) {
      continue;
    }

    keys.add(key);
    left -= width;
  }

  return keys;
});
/** O cartão que abre com o mouse durante o jogo lê daqui. */
watchEffect(() => (shownChips.value = chips.value));
</script>

<style scoped>
.ext-sights {
  display: flex;
  /* Não alarga o painel: o que não couber desce de linha. */
  flex-wrap: wrap;
  width: 0;
  min-width: 100%;
  grid-column: 1 / -1;
  align-items: center;
  gap: var(--ext-space-2);
  padding-bottom: var(--ext-space-2);
  border-bottom: 1px solid var(--ext-line);
}
/* Chefes, raros e o resto, nessa ordem; os feitos vão para o fim. */
.ext-sights > :deep(.ext-sight) {
  flex: none;
}
.ext-sights > :deep(.ext-sight:not([data-state="open"])) {
  order: 1;
}
.ext-sights__guide,
.ext-sights__end {
  order: 2;
}
.ext-sights__guide {
  flex: none;
  color: var(--ext-muted);
}
.ext-sights__guide:hover {
  color: var(--ext-gold);
}
.ext-sights__end {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--ext-space-2);
  margin-inline-start: auto;
}
.ext-sights__deaths {
  color: var(--ext-verdict-caution);
  font-size: var(--ext-text-sm);
}
</style>
