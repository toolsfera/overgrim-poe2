<template>
  <div v-if="candidate || enabledAi" class="ext-theme ext-item-tools">
    <!-- Fixa o item e abre a Oficina com ele escolhido; já fixado, só abre. -->
    <ExtButton
      v-if="candidate"
      class="ext-item-tools__pin"
      :data-pinned="pinned"
      :hint="t(pinned ? 'upgrade.pinned' : 'upgrade.pin')"
      :aria-label="t(pinned ? 'upgrade.pinned' : 'upgrade.pin')"
      @click="pinAndOpen"
      icon="bookmark"
      ><span>{{ t("upgrade.name") }}</span></ExtButton
    >
    <!-- Busca no trade, dentro do overlay, do próximo item para este lugar. -->
    <ExtButton
      v-if="candidate"
      class="ext-item-tools__pin"
      :data-pinned="showUpgrade"
      :aria-expanded="showUpgrade"
      :hint="t('next_upgrade.toggle_hint')"
      @click="showUpgrade = !showUpgrade"
      icon="trend-up"
      ><span>{{ t("next_upgrade.toggle") }}</span></ExtButton
    >
    <ContextualAi
      topic="item"
      :context="context"
      :subject="candidate?.name"
      class="ext-item-ai"
    />
    <GuideUpgradeSearch
      v-if="candidate && showUpgrade"
      :key="item.rawText"
      :category="item.category"
      :info="item.info"
      class="ext-item-tools__panel"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { getSavedConfig } from "@/web/Config";
import type { ParsedItem } from "@/parser";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { itemAiContext } from "../../adapters/ee2-item/item-ai-context";
import { loadModTiers } from "../../adapters/ext-data/load-crafting-data";
import ContextualAi from "../ai/ContextualAi.vue";
import GuideUpgradeSearch from "./GuideUpgradeSearch.vue";
import { selectedBuild } from "../build-checker/selected-build";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";
import {
  makeUpgradeCandidate,
  pinUpgradeCandidate,
  refreshUpgradeCandidate,
  selectedCandidateId,
  upgradeCandidates,
} from "../upgrade/upgrade-candidates";
import { ExtButton } from "../components";

const props = defineProps<{ item: ParsedItem }>();
const { t } = useExtI18n();
const openWidget = useOpenWidget();
const enabledAi = computed(() => getAddonSettings(getSavedConfig()).ai.enabled);
const candidate = computed(() => makeUpgradeCandidate(props.item));
const pinned = computed(() =>
  upgradeCandidates.value.some(({ id }) => id === candidate.value?.id),
);
const context = computed(() => itemAiContext(props.item, selectedBuild.value));
const showUpgrade = ref(false);
// A busca é do item que estava na tela: em outro item, o painel fecha e recomeça vazio.
watch(
  () => props.item.rawText,
  () => (showUpgrade.value = false),
);

/** Com os dados de tier, a Oficina sabe o lado e o tier de cada mod. */
async function fullCandidate() {
  const tiers = await loadModTiers();
  return makeUpgradeCandidate(props.item, tiers.unwrapOr(undefined));
}

// Já fixado: atualiza o diagnóstico guardado com o item de agora.
watch(
  () => (pinned.value ? candidate.value?.id : undefined),
  async (id) => {
    if (!id) return;
    const full = await fullCandidate();
    if (full?.id === id) refreshUpgradeCandidate(full);
  },
  { immediate: true },
);

async function pinAndOpen() {
  if (!candidate.value) return;
  if (pinned.value) {
    selectedCandidateId.value = candidate.value.id;
  } else {
    const full = await fullCandidate();
    if (full) pinUpgradeCandidate(full);
  }
  openWidget?.("ext-upgrade");
}
</script>

<style scoped>
.ext-item-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--ext-space-2);
  margin-bottom: var(--ext-space-2);
}
.ext-item-tools__pin {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-item-tools__pin[data-pinned="true"] i {
  color: var(--ext-gold);
}
.ext-item-tools__panel {
  flex-basis: 100%;
}
.ext-item-ai[data-open="true"] {
  flex-basis: 100%;
}
.ext-item-ai :deep(.ext-ai-cards) {
  max-height: min(14rem, 30vh);
}
</style>
