<template>
  <div class="ext-theme ext-side">
    <MapCheck v-if="isWaystone(item) && maps" :item="item" :config="maps" />
    <template v-else>
      <section class="ext-side__pane ext-side__pane--build">
        <ColumnTitle id="build">
          <div v-if="selectedBuild" class="ext-side__utility">
            <PobActions
              small
              secondary
              :busy="buildBusy"
              @refresh="buildRefreshTick++"
            />
          </div>
          <ExtBadge
            v-else-if="guide"
            tone="gold"
            icon="check"
            :label="
              t(`build_checker.following.badge.${guide.kind}`, {
                name: guide.name,
              })
            "
          />
        </ColumnTitle>
        <div class="ext-side__body">
          <ChargedItemReview
            v-if="isChargedItem(item) && !item.isUnidentified"
            :item="item"
          />
          <ItemQuality v-else :item="item" embedded :open-compare="!hasSteps" />
        </div>
      </section>
      <!-- Lado a lado com o preço, o craft fica embaixo dos dois (PriceCheckWindow). -->
      <CraftLogPanel
        v-if="!joint?.sideBySide.value"
        embedded
        class="ext-side__pane--craft"
      />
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
import { ExtBadge } from "../components";
import { useExtI18n } from "../i18n";
import { useModGuide } from "../build-checker/mod-guide";
import PobActions from "../build-checker/PobActions.vue";
import {
  buildBusy,
  buildRefreshTick,
  selectedBuild,
} from "../build-checker/selected-build";
import CraftLogPanel from "../craft-log/CraftLogPanel.vue";
import ChargedItemReview from "./ChargedItemReview.vue";
import ColumnTitle from "./ColumnTitle.vue";
import ItemQuality from "./ItemQuality.vue";
import { useJointView } from "./joint-view";
import { isWaystone } from "./use-item-views";

/**
 * Ao lado do preço: o item serve para a build? Em abas, sem o preço do lado, o craft vem embaixo.
 * Nome, valor e atalhos ficam só na janela de preço.
 */
defineProps<{ item: ParsedItem }>();
const { t } = useExtI18n();
const joint = useJointView();
/** Sem build, o guia ou modelo que marca os mods. */
const { guide } = useModGuide(() => undefined);
const wm = inject<WidgetManager>("wm")!;
const maps = computed(
  () =>
    (
      wm.widgets.value.find((w) => w.wmType === "item-check") as
        ItemCheckWidget | undefined
    )?.maps,
);
/** Com passos, a pessoa está no meio do craft. */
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
  gap: var(--ext-space-3);
  min-height: 0;
  background: var(--ext-bg);
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
}
.ext-side__pane {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
  background: var(--ext-panel-surface);
}
.ext-side__body {
  flex: 0 1 auto;
  min-height: 0;
  padding: var(--ext-space-4);
  overflow-y: auto;
}
.ext-side__pane--craft {
  max-height: 40%;
}
.ext-side__utility :deep(button) {
  border-color: transparent;
  background: transparent;
  box-shadow: none;
  color: var(--ext-muted);
}
.ext-side__utility :deep(button:hover) {
  background: var(--ext-hover);
  color: var(--ext-gold);
}
</style>
