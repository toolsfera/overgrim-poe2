<template>
  <div class="ext-theme ext-side">
    <MapCheck v-if="isWaystone(item) && maps" :item="item" :config="maps" />
    <template v-else>
      <section class="ext-side__cell ext-side__cell--build">
        <header class="ext-side__head">
          <h3 class="ext-side__title">{{ t("item_views.build") }}</h3>
          <PobActions small :busy="buildBusy" @refresh="buildRefreshTick++" />
        </header>
        <ChargedItemReview
          v-if="isChargedItem(item) && !item.isUnidentified"
          :item="item"
        />
        <ItemQuality v-else :item="item" embedded :open-compare="!hasSteps" />
      </section>
      <section
        class="ext-side__cell ext-side__cell--craft"
        :class="{ 'ext-side__cell--half': hasSteps }"
      >
        <CraftLogPanel embedded />
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from "vue";
import type { ParsedItem } from "@/parser";
import type { ItemCheckWidget } from "@/web/item-check/widget";
import MapCheck from "@/web/map-check/MapCheck.vue";
import type { WidgetManager } from "@/web/overlay/interfaces";
import { isChargedItem } from "../../adapters/ee2-item/charged-item";
import { craftHistory, openCraftId } from "../craft-log/craft-log-store";
import PobActions from "../build-checker/PobActions.vue";
import { buildBusy, buildRefreshTick } from "../build-checker/selected-build";
import CraftLogPanel from "../craft-log/CraftLogPanel.vue";
import { useExtI18n } from "../i18n";
import ChargedItemReview from "./ChargedItemReview.vue";
import ItemQuality from "./ItemQuality.vue";
import { isWaystone } from "./use-item-views";

/**
 * Ao lado do preço, cada quadro com uma pergunta: serve para a build (em cima) e vale
 * gastar mais um orbe (embaixo). Nome, valor e atalhos ficam só na janela de preço.
 */
defineProps<{ item: ParsedItem }>();
const { t } = useExtI18n();
const wm = inject<WidgetManager>("wm")!;
const maps = computed(
  () =>
    (
      wm.widgets.value.find((w) => w.wmType === "item-check") as
        ItemCheckWidget | undefined
    )?.maps,
);
/** Sem passos ainda, só cabe o conselho do orbe: o quadro fica pequeno. */
const hasSteps = computed(
  () =>
    (craftHistory.value.find((h) => h.id === openCraftId.value)?.steps.length ??
      0) > 1,
);
</script>

<style scoped>
.ext-side {
  display: flex;
  flex-direction: column;
  height: 100%;
  border-inline: 1px solid var(--ext-line);
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
}
.ext-side__cell {
  overflow-y: auto;
  padding: var(--ext-space-3);
}
/* Ocupa o que o quadro de baixo deixar; assim a coluna vai até o fim da tela. */
.ext-side__cell--build {
  flex: 1 1 0;
  min-height: 0;
}
.ext-side__cell--craft {
  flex: none;
  max-height: 50%;
  border-top: 1px solid var(--ext-bronze);
}
.ext-side__cell--half {
  flex-basis: 50%;
}
.ext-side__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-3);
  margin-bottom: var(--ext-space-3);
}
.ext-side__title {
  color: var(--ext-gold);
  font: 1rem var(--ext-font-display);
}
</style>
