<template>
  <section
    class="ext-theme ext-quality"
    :class="{ 'ext-quality--embedded': embedded }"
  >
    <template v-if="invites && embedded">
      <BuildInvite />
      <BuildTemplatePicker v-if="!selectedPlan" />
    </template>
    <QualityHeader
      v-if="showHeader"
      :item="item"
      :embedded="embedded"
      :answered-above="answeredAbove"
      :piece-note="pieceNote"
      :answer="shownAnswer"
      :pills="pills"
      :explain="answerExplain"
    >
      <template #title><slot name="title" /></template>
    </QualityHeader>
    <template v-if="invites && !embedded">
      <BuildInvite />
      <BuildTemplatePicker v-if="!selectedPlan" />
    </template>
    <ReplacePicker
      v-if="places.length"
      class="ext-quality__replace"
      :places="places"
      @pick="pick"
    />
    <BuildSyncNotice
      class="ext-quality__replace"
      :sync="sync"
      @update="updateBuild"
    />

    <template v-if="!item.isUnidentified">
      <ItemPotential
        v-if="potential && !embedded && !compact"
        :potential="potential"
        :equipped="equippedName"
      />
      <p v-if="guideNote" class="ext-quality__muted">{{ guideNote }}</p>
      <!-- Uma parte por vez, com as abas sempre à vista: nada fica escondido no fim da coluna. -->
      <AppTabs
        v-if="tabs.length > 1"
        nav
        class="ext-quality__tabs"
        :model-value="tab"
        :tabs="tabs"
        :label="t('quality.tabs')"
        @update:model-value="savedTab = $event"
      />
      <!-- Os mods, uma linha cada: serve ou não, lugar no guia e nota do tier. -->
      <QualityModList
        v-if="tab === 'mods'"
        :groups="shownGroups"
        :compact="compact"
        :guide-kind="modGuide?.kind"
      />
      <AppButton
        v-if="compact && relevant.hidden"
        small
        class="ext-quality__more"
        :aria-expanded="showAll"
        :label="
          showAll
            ? t('compact.fewer_mods')
            : t('compact.more_mods', { n: relevant.hidden }, relevant.hidden)
        "
        @click="showAll = !showAll"
      />
      <p
        v-if="tab === 'mods' && build && !rows.length"
        class="ext-quality__muted"
      >
        {{ t("quality.no_mods") }}
      </p>

      <!-- O que o guia pede, contra a peça em uso: completa a lista de cima. -->
      <QualityGuideCompare
        v-if="tab === 'mods' && active && !compact"
        :title="compareTitle"
        :header-text="compareHeaderText"
        :coverage="guideCoverage"
        :coverage-tone="guideCoverageTone"
        :base-text="guideBaseText"
        :base-said="baseSaid"
        :is-guide-base="isGuideBase"
        :rows="comparisonRows"
        :from-guide="fromGuide"
      />

      <section v-if="tab !== 'mods'" class="ext-quality__detail">
        <QualityNextStep
          v-if="tab === 'next' && next"
          :next="next"
          :open-slots="openSlots"
          :next-text="nextText"
          :removes-useless="removesUseless"
          :more-steps="moreSteps"
        />

        <ModTiers v-else-if="tab === 'tiers'" :item="item" force embedded />
      </section>
    </template>

    <ItemBuildAi v-if="!embedded && !compact" :item="item" />
  </section>
</template>

<script setup lang="ts">
import { AppButton, AppTabs } from "../components";
import { computed } from "vue";
import { ItemRarity, type ParsedItem } from "@/parser";
import {
  buildGemTags,
  type BuildForFit,
} from "../../core/build-checker/build-fit";
import { itemSlot, salvageClass } from "../../adapters/ee2-item/item-slot";
import { useToolStorage } from "../../adapters/host/tool-storage";
import { useModGuide } from "../build-checker/mod-guide";
import { selectedBuild, selectedPlan } from "../build-checker/selected-build";
import { useExtI18n } from "../i18n";
import BuildInvite from "./BuildInvite.vue";
import BuildTemplatePicker from "./BuildTemplatePicker.vue";
import BuildSyncNotice from "./BuildSyncNotice.vue";
import ItemPotential from "./ItemPotential.vue";
import ReplacePicker from "./ReplacePicker.vue";
import ItemBuildAi from "./ItemBuildAi.vue";
import { useModTierRows } from "./mod-tier-rows";
import ModTiers from "./ModTiers.vue";
import { useJointView } from "./joint-view";
import { useItemComparison } from "./use-item-comparison";
import QualityHeader from "./item-quality/QualityHeader.vue";
import QualityModList from "./item-quality/QualityModList.vue";
import QualityGuideCompare from "./item-quality/QualityGuideCompare.vue";
import QualityNextStep from "./item-quality/QualityNextStep.vue";
import { useQualityCatalog } from "./item-quality/use-quality-catalog";
import { useQualityGuide } from "./item-quality/use-quality-guide";
import { useQualityMods } from "./item-quality/use-quality-mods";
import { useQualityAnswer } from "./item-quality/use-quality-answer";
import {
  useQualityDiagnosis,
  useQualityNext,
} from "./item-quality/use-quality-craft";

const props = defineProps<{
  item: ParsedItem;
  /** Ao lado do preço: sem nome, valor, potencial e atalhos, que os vizinhos já mostram. */
  embedded?: boolean;
  /** Só a resposta e os mods que importam. */
  compact?: boolean;
}>();

const { t } = useExtI18n();
const compare = useItemComparison(() => props.item);
const {
  active,
  equippedName,
  fromGuide,
  pick,
  places,
  priorities,
  rows: comparisonRows,
  sync,
  updateBuild,
} = compare;

const build = selectedBuild;
/** Sem build, quem diz o que serve é o guia escolhido ou um modelo; nunca "para a sua build". */
const { guide: modGuide } = useModGuide(() => props.item.category);
/** Junto do preço o convite abre a coluna; sozinha, a janela começa pelo nome do item. */
const invites = computed(
  () => !build.value && !props.compact && !props.item.isUnidentified,
);

const { gems, catalog, marketWeights } = useQualityCatalog();

const CRAFTABLE = new Set<ItemRarity>([
  ItemRarity.Normal,
  ItemRarity.Magic,
  ItemRarity.Rare,
]);
/** Equipamento normal, mágico ou raro: o que tem valor de base a avaliar. */
const valued = computed(
  () =>
    !props.item.isUnidentified &&
    CRAFTABLE.has(props.item.rarity!) &&
    Boolean(itemSlot(props.item) ?? salvageClass(props.item.category)),
);
const {
  guideCoverage,
  guideCoverageTone,
  compareHeaderText,
  compareTitle,
  pieceNote,
  isGuideBase,
  guideBaseText,
} = useQualityGuide({
  item: () => props.item,
  compare,
  tiers: () => catalog.value.tiers,
  valued: () => valued.value,
});

const fitBuild = computed<BuildForFit | null>(() =>
  build.value
    ? {
        character: build.value.character,
        findings: build.value.findings,
        gemTags: buildGemTags(build.value.character, gems.value),
        priorities: priorities.value,
      }
    : null,
);

const {
  rows: tierRows,
  rowsFor: tiersOf,
  loadError: tierError,
} = useModTierRows(() => props.item, { force: () => true });

const {
  rows,
  modRows,
  guideNote,
  groups,
  relevant,
  showAll,
  shownGroups,
  baseSaid,
  usefulCount,
  fit,
} = useQualityMods({
  item: () => props.item,
  compact: () => !!props.compact,
  fitBuild,
  modGuide,
  tiersOf,
  isGuideBase,
  marketWeights,
});

const { diagnosis, openAffixes, moreSteps, openSlots } = useQualityDiagnosis({
  item: () => props.item,
  catalog,
  fitBuild,
});
const { potential, answerInput, answerExplain, shownAnswer, pills } =
  useQualityAnswer({
    item: () => props.item,
    embedded: () => !!props.embedded,
    compare,
    catalog,
    fitBuild,
    modGuide,
    modRows,
    fit,
    usefulCount,
    openAffixes,
    valued,
  });
const { next, removesUseless, nextText } = useQualityNext({
  item: () => props.item,
  valued,
  diagnosis,
  answerInput,
  fitBuild,
  groups,
});

/** Com o preço, a faixa do topo já traz a resposta. */
const inDecision = computed(() => props.compact && props.embedded);
const joint = useJointView();
const answeredAbove = computed(() => !!props.embedded && !!joint?.active.value);
const showHeader = computed(
  () =>
    props.item.isUnidentified ||
    (!inDecision.value && (!answeredAbove.value || !!pieceNote.value)),
);

type Tab = "mods" | "next" | "tiers";
const tabs = computed(() =>
  (
    [
      { value: "mods", label: t("quality.mods_tab"), available: true },
      {
        value: "next",
        label: t("quality.next_title"),
        available: Boolean(next.value),
      },
      {
        value: "tiers",
        label: t("quality.tiers_details"),
        available: Boolean(tierRows.value.length || tierError.value),
      },
    ] as const
  ).filter(({ available }) => available && !props.compact),
);
/** Fica a aba da última vez; se o item não a tem, os mods. */
const savedTab = useToolStorage<Tab>("item-quality-tab", "mods");
const tab = computed<Tab>(() =>
  tabs.value.some(({ value }) => value === savedTab.value)
    ? savedTab.value
    : "mods",
);
</script>

<style scoped src="./item-quality/quality-parts.css"></style>

<style scoped>
.ext-quality {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-4);
  padding: var(--ext-window-pad);
  background: var(--ext-panel);
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
}
.ext-quality--embedded {
  gap: var(--ext-space-3);
  padding: 0;
  background: none;
}
/* Presas no alto da coluna: a aba aberta e as outras continuam à vista ao rolar. */
.ext-quality__tabs {
  position: sticky;
  top: 0;
  z-index: 2;
  background: var(--ext-panel);
}
.ext-quality--embedded .ext-quality__tabs {
  top: calc(-1 * var(--ext-space-4));
  margin-top: calc(-1 * var(--ext-space-2));
  padding-block: var(--ext-space-2);
}
.ext-quality__more {
  align-self: start;
}
</style>
