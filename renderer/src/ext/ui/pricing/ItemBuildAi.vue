<template>
  <div
    v-if="candidate || canEditSockets || enabledAi"
    class="ext-theme ext-item-tools"
  >
    <!-- Fixa o item e abre a Oficina com ele escolhido; já fixado, só abre. -->
    <ExtButton
      v-if="candidate"
      small
      variant="ghost"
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
      small
      variant="ghost"
      class="ext-item-tools__pin"
      :data-pinned="showUpgrade"
      :aria-expanded="showUpgrade"
      :hint="t('next_upgrade.toggle_hint')"
      @click="toggleUpgrade"
      icon="trend-up"
      ><span>{{ t("next_upgrade.toggle") }}</span></ExtButton
    >
    <!-- Simulador de runas, Soul Cores ou catalisadores (só quando a peça aceita). -->
    <ExtButton
      v-if="canEditSockets"
      small
      variant="ghost"
      class="ext-item-tools__pin"
      :data-pinned="showSockets"
      :aria-expanded="showSockets"
      :hint="msg.runes_hint"
      :icon="isCatalyst ? 'essence' : 'socket'"
      @click="toggleSockets"
      ><span>{{
        isCatalyst ? msg.catalysts_button : msg.runes_button
      }}</span></ExtButton
    >
    <ContextualAi
      topic="item"
      :context="context"
      :subject="candidate?.name"
      class="ext-item-ai"
    />
    <GuideUpgradeSearch
      v-if="candidate && showUpgrade"
      :key="`up-${item.rawText}`"
      :category="item.category"
      :info="item.info"
      class="ext-item-tools__panel"
    />
    <div v-if="canEditSockets && showSockets" class="ext-item-tools__panel">
      <ItemEditorV2 :item="item" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { getSavedConfig } from "@/web/Config";
import { ItemCategory, ItemRarity, type ParsedItem } from "@/parser";
import ItemEditorV2 from "@/web/price-check/item-editor/ItemEditorV2.vue";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { itemAiContext } from "../../adapters/ee2-item/item-ai-context";
import { loadModTiers } from "../../adapters/ext-data/load-crafting-data";
import ContextualAi from "../ai/ContextualAi.vue";
import GuideUpgradeSearch from "./GuideUpgradeSearch.vue";
import { usePricingMessages } from "./pricing-messages";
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
const msg = usePricingMessages();
const openWidget = useOpenWidget();
const enabledAi = computed(() => getAddonSettings(getSavedConfig()).ai.enabled);
const candidate = computed(() => makeUpgradeCandidate(props.item));
const pinned = computed(() =>
  upgradeCandidates.value.some(({ id }) => id === candidate.value?.id),
);
const context = computed(() => itemAiContext(props.item, selectedBuild.value));
const isCatalyst = computed(
  () =>
    props.item.category === ItemCategory.Ring ||
    props.item.category === ItemCategory.Amulet ||
    props.item.category === ItemCategory.Jewel,
);
const canEditSockets = computed(() => {
  const plainNormal =
    props.item.rarity === ItemRarity.Normal && props.item.newMods.length === 0;
  if (plainNormal) return false;
  return (
    (props.item.augmentSockets?.augments.length ?? 0) > 0 || isCatalyst.value
  );
});
const showUpgrade = ref(false);
const showSockets = ref(false);
// A busca e os encaixes são do item na tela: ao trocar, fecham.
watch(
  () => props.item.rawText,
  () => {
    showUpgrade.value = false;
    showSockets.value = false;
  },
);

function toggleUpgrade() {
  showUpgrade.value = !showUpgrade.value;
  if (showUpgrade.value) showSockets.value = false;
}

function toggleSockets() {
  showSockets.value = !showSockets.value;
  if (showSockets.value) showUpgrade.value = false;
}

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
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-2);
  margin-bottom: var(--ext-space-2);
}
.ext-item-tools__pin {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  color: var(--ext-muted);
}
.ext-item-tools__pin:hover,
.ext-item-tools__pin[data-pinned="true"] {
  color: var(--ext-gold);
}
.ext-item-tools__panel {
  flex-basis: 100%;
  margin-top: var(--ext-space-1);
}
.ext-item-ai[data-open="true"] {
  flex-basis: 100%;
}
.ext-item-ai :deep(> button) {
  border-color: transparent;
  background: transparent;
  color: var(--ext-muted);
  font-size: var(--ext-control-sm-text);
  height: var(--ext-control-sm);
  padding: 0 var(--ext-control-sm-pad);
}
.ext-item-ai :deep(> button:hover) {
  color: var(--ext-gold);
  background: var(--ext-hover);
}
.ext-item-ai :deep(.ext-ai-cards) {
  max-height: min(14rem, 30vh);
}
</style>
