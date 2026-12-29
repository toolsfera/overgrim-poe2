<template>
  <section
    class="ext-theme ext-quality"
    :class="{ 'ext-quality--embedded': embedded }"
  >
    <template v-if="invites && embedded">
      <BuildInvite />
      <BuildTemplatePicker v-if="!selectedPlan" />
    </template>
    <header
      v-if="showHeader"
      class="ext-quality__header"
      :class="{ 'ext-banner ext-banner--compact': !embedded }"
    >
      <slot name="title" />
      <p v-if="item.isUnidentified" class="ext-quality__muted">
        {{ t("quality.unidentified") }}
      </p>
      <!-- A faixa do topo já deu a resposta: aqui fica só o que ela não diz. -->
      <p v-else-if="answeredAbove && pieceNote" class="ext-quality__muted">
        {{ pieceNote }}
      </p>
      <ItemAnswer
        v-else-if="shownAnswer && !answeredAbove"
        :quiet="embedded"
        :tone="shownAnswer.tone"
        :headline="shownAnswer.headline"
        :pills="embedded ? [] : pills"
        :unique-note="pieceNote"
        :explain-title="answerExplain?.title"
        :explain-body="answerExplain?.body"
      />
      <!-- Junto do preço, os números já estão na faixa do topo. -->
      <ItemImpact v-if="!embedded" :item="item" class="ext-quality__gain" />
    </header>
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
      <ExtTabs
        v-if="tabs.length > 1"
        nav
        class="ext-quality__tabs"
        :model-value="tab"
        :tabs="tabs"
        :label="t('quality.tabs')"
        @update:model-value="savedTab = $event"
      />
      <!-- Os mods, uma linha cada: serve ou não, lugar no guia e nota do tier. -->
      <div
        v-if="tab === 'mods'"
        class="ext-quality__groups"
        :data-cols="!compact || undefined"
      >
        <section
          v-for="group in shownGroups"
          :key="group.id"
          class="ext-quality__group"
          :data-group="group.id"
        >
          <h4 v-if="group.title && !compact" class="ext-quality__group-title">
            {{ group.title }}
            <span class="ext-quality__count">{{ group.rows.length }}</span>
          </h4>
          <p v-if="group.line" class="ext-quality__unused">{{ group.line }}</p>
          <ul v-else class="ext-quality__list">
            <li
              v-for="row in group.rows"
              :key="row.key"
              class="ext-quality__row"
              :title="rowHint(row)"
            >
              <ExtIcon
                :class="{ 'ext-quality__ok': row.fits }"
                :name="
                  row.fits ? 'check' : group.id === 'maybe' ? 'plus' : 'minus'
                "
                v-if="group.id !== 'all'"
                class="ext-quality__mark"
              />
              <span class="ext-quality__mod">
                <ModValueText :text="row.label" />
              </span>
              <!-- De onde o mod veio: o orbe, o osso do Abismo, a runa ou a base. -->
              <span v-if="row.kind" class="ext-quality__kind" :title="row.kind">
                <img v-if="row.source" :src="row.source" :alt="row.kind" />
                <template v-else>{{ row.kind }}</template>
              </span>
              <span v-if="!compact" class="ext-quality__why">{{
                whyText(row.notes)
              }}</span>
              <span v-if="!compact" class="ext-quality__rank">{{
                row.rank &&
                t(
                  modGuide?.kind === "template"
                    ? "quality.template.rank"
                    : "quality.guide_rank",
                  { rank: row.rank },
                )
              }}</span>
              <ExtFilterTierBadge
                v-if="row.tiers.length"
                :rows="row.tiers"
                :no-roll="!compact"
              />
            </li>
          </ul>
        </section>
      </div>
      <ExtButton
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
      <section
        v-if="tab === 'mods' && active && !compact"
        class="ext-quality__detail ext-quality__details-body"
      >
        <h4 class="ext-quality__group-title">{{ compareTitle }}</h4>
        <div class="ext-quality__compare-meta">
          <p v-if="compareHeaderText" class="ext-quality__muted">
            {{ compareHeaderText }}
          </p>
          <ExtIcon
            name="info"
            class="ext-quality__info"
            role="img"
            :data-tooltip-title="t('quality.compare.short_title')"
            :title="t('quality.compare.note')"
            :aria-label="t('quality.compare.note')"
          />
          <ExtBadge
            v-if="guideCoverage"
            :tone="guideCoverageTone"
            :label="guideCoverage"
            class="ext-quality__coverage"
          />
        </div>
        <p v-if="guideBaseText && !baseSaid" class="ext-quality__guide-base">
          <ExtIcon v-if="isGuideBase" name="check" class="ext-quality__ok" />
          <span>{{ guideBaseText }}</span>
        </p>
        <ItemCompare :rows="comparisonRows" :from-guide="fromGuide" />
      </section>

      <section v-if="tab !== 'mods'" class="ext-quality__detail">
        <div v-if="tab === 'next' && next" class="ext-quality__details-body">
          <p v-if="openSlots" class="ext-quality__muted">{{ openSlots }}</p>
          <p class="ext-quality__next">
            <img v-if="next.icon" :src="next.icon" alt="" />
            <span>{{ nextText }}</span>
          </p>
          <ul
            v-if="next.list.length && !removesUseless"
            class="ext-quality__bullets"
          >
            <li v-for="line in next.list" :key="line">{{ line }}</li>
          </ul>
          <template v-for="pool in next.pools" :key="pool.side">
            <p class="ext-quality__muted">{{ pool.summary }}</p>
            <ul v-if="pool.useful.length" class="ext-quality__bullets">
              <li v-for="line in pool.useful.slice(0, 5)" :key="line">
                {{ line }}
              </li>
            </ul>
          </template>
          <div v-if="next.omens.length" class="ext-quality__chips">
            <span class="ext-quality__muted">{{
              t("upgrade.workshop.omens")
            }}</span>
            <span
              v-for="omen in next.omens"
              :key="omen.name"
              class="ext-quality__chip"
              :title="omen.detail"
            >
              <img v-if="omen.icon" :src="omen.icon" alt="" />
              {{ omen.name }}
            </span>
          </div>
          <p v-if="moreSteps" class="ext-quality__muted">
            {{ t("quality.next_more", { count: moreSteps }) }}
          </p>
        </div>

        <ModTiers v-else-if="tab === 'tiers'" :item="item" force embedded />
      </section>
    </template>

    <ItemBuildAi v-if="!embedded && !compact" :item="item" />
  </section>
</template>

<script setup lang="ts">
import { ExtBadge, ExtButton, ExtIcon, ExtTabs } from "../components";
import { computed, onMounted, shallowRef, watch } from "vue";
import { ItemRarity, type ParsedItem } from "@/parser";
import { AppConfig } from "../../adapters/ee2/config";
import { ModifierType } from "@/parser/modifiers";
import {
  buildFit,
  buildGemTags,
  LOSS,
  type BuildForFit,
  type FitReason,
} from "../../core/build-checker/build-fit";
import { priorityFor } from "../../core/build-plan/slot-priorities";
import { modInterest } from "../../core/build-checker/mod-interest";
import {
  modPoints,
  SOUGHT_AFTER_POINTS,
  type RareEstimateWeights,
  type RareModInput,
} from "../../core/pricing/rare-estimate";
import { loadRareEstimateWeights } from "../../adapters/ext-data/load-rare-estimate-weights";
import {
  itemAnswer,
  worthCrafting,
  type FitLevel,
} from "../../core/crafting/item-answer";
import {
  diagnoseItem,
  type DiagnosisCatalog,
} from "../../core/crafting/item-diagnosis";
import { itemPotential } from "../../core/crafting/potential";
import { relevantMods } from "../../core/pricing/relevant-mods";
import type { Gem } from "../../core/reference/gems";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { uniqueForTrade } from "../../adapters/ee2-data/skill-base";
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import { localizedBaseName } from "../../adapters/ee2-data/weapon-class";
import { diagnosisItemOf } from "../../adapters/ee2-item/diagnosis-input";
import {
  guideBaseFor,
  guideUniqueFor,
  itemSlot,
  salvageClass,
} from "../../adapters/ee2-item/item-slot";
import { itemLines, modLabel } from "../../adapters/ee2-item/rare-input";
import {
  loadEssences,
  loadGems,
  loadModTiers,
  loadOmens,
} from "../../adapters/ext-data/load-crafting-data";
import { useToolStorage } from "../../adapters/host/tool-storage";
import { useGuidePiece } from "./use-guide-piece";
import { useModGuide } from "../build-checker/mod-guide";
import { selectedBuild, selectedPlan } from "../build-checker/selected-build";
import ModValueText from "../crafting/ModValueText";
import { formatNumber, useExtI18n } from "../i18n";
import { useWorkshopSteps } from "../upgrade/workshop-steps";
import ItemAnswer, { type AnswerPill } from "./ItemAnswer.vue";
import ItemCompare from "./ItemCompare.vue";
import BuildInvite from "./BuildInvite.vue";
import BuildTemplatePicker from "./BuildTemplatePicker.vue";
import BuildSyncNotice from "./BuildSyncNotice.vue";
import ItemImpact from "./ItemImpact.vue";
import ItemPotential from "./ItemPotential.vue";
import ReplacePicker from "./ReplacePicker.vue";
import ItemBuildAi from "./ItemBuildAi.vue";
import ExtFilterTierBadge from "./FilterTierBadge.vue";
import { useModTierRows, type ModTierRow } from "./mod-tier-rows";
import ModTiers from "./ModTiers.vue";
import { useBaseValue } from "./use-base-value";
import { publishTo, useJointView } from "./joint-view";
import { formatAnswerExplain } from "./answer-explain";
import { usePricingMessages } from "./pricing-messages";
import { useItemComparison } from "./use-item-comparison";
import { usePriceText } from "./use-price-text";

const props = defineProps<{
  item: ParsedItem;
  /** Ao lado do preço: sem nome, valor, potencial e atalhos, que os vizinhos já mostram. */
  embedded?: boolean;
  /** Só a resposta e os mods que importam. */
  compact?: boolean;
}>();

const { t, locale } = useExtI18n();
const msg = usePricingMessages();
const num = (value: number) => formatNumber(value, locale.value);
const { stepOf } = useWorkshopSteps();
const {
  active,
  candidateMods,
  comparison,
  currentMods,
  equippedBaseLabel,
  equippedName,
  equippedText,
  fromGuide,
  pick,
  places,
  priorities,
  replacedSlotLabel,
  replacesText,
  rows: comparisonRows,
  swap,
  sync,
  updateBuild,
  worn,
  wornBy,
} = useItemComparison(() => props.item);
const guideCoverageHits = computed(
  () => comparisonRows.value.filter((row) => row.hasCandidate).length,
);
const guideCoverage = computed(() => {
  if (!fromGuide.value || !comparisonRows.value.length) return "";
  return t("quality.answer.guide_coverage", {
    hits: num(guideCoverageHits.value),
    total: num(comparisonRows.value.length),
  });
});
const guideCoverageTone = computed(() => {
  const hits = guideCoverageHits.value;
  const total = comparisonRows.value.length;
  if (!total || hits === 0) return "muted" as const;
  if (hits >= 3 || hits === total) return "good" as const;
  return "gold" as const;
});
const compareHeaderText = computed(() => {
  if (!worn.value) return equippedText.value;
  const slot = replacedSlotLabel.value;
  const name = equippedBaseLabel.value;
  return name
    ? msg.value.compare.worn_prefix
        .replace("{slot}", slot)
        .replace("{name}", name)
    : msg.value.compare.worn_slot_only.replace("{slot}", slot);
});

const build = selectedBuild;
/** Sem build, quem diz o que serve é o guia escolhido ou um modelo; nunca "para a sua build". */
const { guide: modGuide } = useModGuide(() => props.item.category);
const guideNote = computed(() => {
  const guide = modGuide.value;
  if (!guide || !rows.value.length) return "";
  if (!guide.priorities.length)
    return t(`quality.${guide.kind}.no_piece`, { name: guide.name });
  return props.compact
    ? t(`quality.${guide.kind}.by`, { name: guide.name })
    : "";
});
const rankHint = (rank: number) =>
  t(
    modGuide.value?.kind === "template"
      ? "quality.template.rank_hint"
      : "quality.reason.priority",
    { rank },
  );
/** Junto do preço o convite abre a coluna; sozinha, a janela começa pelo nome do item. */
const invites = computed(
  () => !build.value && !props.compact && !props.item.isUnidentified,
);
const buildName = computed(() => {
  const c = build.value?.character;
  if (!c) return "";
  return t("build_checker.summary", {
    cls: c.ascendancy ?? c.className ?? "?",
    level: c.level,
  });
});

const gems = shallowRef<Gem[]>([]);
const catalog = shallowRef<DiagnosisCatalog>({ essences: [], omens: [] });
onMounted(async () => {
  const [gemData, essences, omens, tiers, weights] = await Promise.all([
    loadGems(),
    loadEssences(),
    loadOmens(),
    loadModTiers(),
    loadRareEstimateWeights(),
  ]);
  marketWeights.value = weights.unwrapOr(undefined);
  gems.value = gemData.unwrapOr([]);
  catalog.value = {
    essences: essences.unwrapOr([]),
    omens: omens.unwrapOr([]),
    tiers: tiers.unwrapOr(undefined),
  };
});

const guideBase = computed(() =>
  guideBaseFor(props.item.category, build.value?.slots),
);
const guideUnique = computed(() =>
  guideUniqueFor(props.item.category, build.value?.slots),
);
const otherPiece = useGuidePiece(
  () => props.item,
  () => catalog.value.tiers,
);
const otherPieceNote = computed(() =>
  otherPiece.value
    ? t("quality.answer.other_piece", { type: otherPiece.value })
    : "",
);
const uniqueNote = computed(() => {
  const target = guideUnique.value;
  if (!target) return "";
  const name = uniqueForTrade(target).name;
  return t(
    valued.value
      ? "quality.answer.unique_alternative"
      : "quality.answer.unique",
    { name },
  );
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

const KIND: Partial<Record<ModifierType, string>> = {
  [ModifierType.Implicit]: "implicit",
  [ModifierType.Enchant]: "enchant",
  [ModifierType.Augment]: "rune",
  [ModifierType.AddedAugment]: "rune",
  [ModifierType.Fractured]: "fractured",
  [ModifierType.Desecrated]: "desecrated",
};

/** O que costuma dar cada tipo de mod; o texto do item não diz qual presságio foi usado. */
function sourceOf(kind: string): string | undefined {
  switch (kind) {
    case "fractured":
      return "Fracturing Orb";
    case "enchant":
      return props.item.isCorrupted ? "Vaal Orb" : undefined;
    case "rune":
      return "Iron Rune";
    case "implicit":
      return props.item.info.refName;
    case "desecrated": {
      const slot = itemSlot(props.item) ?? "";
      if (/^(?:weapon|quiver)/.test(slot)) return "Preserved Jawbone";
      return /^(?:ring|amulet|belt)/.test(slot)
        ? "Preserved Collarbone"
        : "Preserved Rib";
    }
  }
}

const ROLLED = new Set<ModifierType>([
  ModifierType.Explicit,
  ModifierType.Fractured,
  ModifierType.Desecrated,
]);

interface Row {
  key: number;
  label: string;
  refs: string[];
  /** Só mods que rolaram (não runa nem implícito), para o valor de venda. */
  rolled?: RareModInput;
  kind?: string;
  /** O ícone do que deu este mod. */
  source?: string;
  reasons: FitReason[];
  /** Habilidade que a própria base concede: não é um mod que rolou. */
  fromBase: boolean;
  tiers: ModTierRow[];
}

interface Note {
  /** Uma ou duas palavras, para a coluna. */
  short: string;
  /** A frase inteira, na dica da linha. */
  text: string;
}

function guideReasons(label: string, refs: string[]): FitReason[] {
  const wanted = modGuide.value?.priorities ?? [];
  if (LOSS.test(label)) return [];
  return refs.flatMap((ref) => {
    const priority = priorityFor(ref, wanted);
    return priority
      ? [{ kind: "priority", rank: priority.rank, text: priority.text }]
      : [];
  });
}

const rows = computed<Row[]>(() => {
  const lines = itemLines(props.item);
  return props.item.newMods
    .filter((mod) => mod.info.type !== ModifierType.Pseudo)
    .map((mod, index) => {
      const label = modLabel(mod, lines);
      const refs = mod.stats.map((stat) => stat.stat.ref);
      const kind = KIND[mod.info.type];
      const vaal = kind === "enchant" && props.item.isCorrupted;
      const reasons = fitBuild.value
        ? (buildFit([{ label, refs }], fitBuild.value)[0]?.reasons ?? [])
        : guideReasons(label, refs);
      return {
        key: index,
        label,
        refs,
        rolled: ROLLED.has(mod.info.type)
          ? { label, tier: mod.info.tier, tags: mod.info.tags }
          : undefined,
        kind: vaal
          ? t("craft_log.corrupted")
          : kind && t(`quality.kind.${kind}`),
        source: kind && itemIcon(sourceOf(kind) ?? ""),
        reasons,
        fromBase: mod.info.type === ModifierType.Skill,
        tiers: tiersOf([mod]).filter((row) => row.rank),
      };
    })
    .filter((row) => row.label.trim());
});

/** Lugar do mod na lista de prioridades do guia (1 = o mais importante). */
function guideRank(row: Row): number | undefined {
  const ranks = row.reasons.flatMap((r) =>
    r.kind === "priority" ? [r.rank] : [],
  );
  return ranks.length ? Math.min(...ranks) : undefined;
}

const isGuideBase = computed(
  () =>
    guideBase.value?.toLowerCase() === props.item.info.refName.toLowerCase(),
);
const localizedGuideBase = computed(() =>
  guideBase.value ? localizedBaseName(guideBase.value) : "",
);
const guideBaseText = computed(() => {
  if (!localizedGuideBase.value || guideUnique.value) return "";
  const tpl = isGuideBase.value
    ? msg.value.compare.guide_base_match
    : msg.value.compare.guide_base_other;
  return tpl.replace("{base}", localizedGuideBase.value);
});

/** Só mods: a habilidade da base não conta como "mod sem uso". */
const modRows = computed(() => rows.value.filter((row) => !row.fromBase));

const marketWeights = shallowRef<RareEstimateWeights>();

const why = computed(() => msg.value.why);
/** Mana, defesa, velocidade...: o próprio mod já diz, e a coluna fica vazia. */
const whyShort = (kind: string) =>
  (why.value as Record<string, string | undefined>)[kind] ?? "";

/** Por que um mod fora do guia ainda interessa: ajuda a build ou ajuda a vender. */
function maybeNotes(row: Row): Note[] {
  const notes: Note[] = [];
  for (const ref of row.refs) {
    const interest = modInterest(row.label, ref, fitBuild.value!);
    if (!interest) continue;
    const gems = interest.kind === "skills" ? interest.gems : [];
    notes.push({
      short: whyShort(interest.kind),
      text: t(`quality.maybe.${interest.kind}`, { gems: gems.join(", ") }),
    });
    break;
  }
  if (
    marketWeights.value &&
    row.rolled &&
    modPoints(row.rolled, marketWeights.value, itemSlot(props.item)) >=
      SOUGHT_AFTER_POINTS
  )
    notes.push({ short: why.value.sells, text: t("quality.maybe.sells") });
  return notes;
}

const groups = computed(() => {
  const plain = (row: Row) => ({
    ...row,
    notes: [] as Note[],
    fits: false,
    rank: undefined as number | undefined,
  });
  const guide = modGuide.value;
  if (!fitBuild.value && guide?.priorities.length) {
    const wanted = rows.value
      .filter((row) => row.reasons.length)
      .map((row) => ({ ...plain(row), fits: true, rank: guideRank(row) }))
      .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
    return [
      {
        id: "useful",
        title: t(`quality.${guide.kind}.by`, { name: guide.name }),
        rows: wanted,
      },
      {
        id: "useless",
        title: t(`quality.${guide.kind}.others`),
        rows: modRows.value.filter((row) => !row.reasons.length).map(plain),
      },
      // A habilidade que a base concede não é um mod: fica à parte, sem "não serve".
      {
        id: "base",
        title: t("quality.from_base"),
        rows: rows.value.filter((row) => row.fromBase).map(plain),
      },
    ].filter((group) => group.rows.length);
  }
  if (!fitBuild.value)
    return [{ id: "all", title: "", rows: rows.value.map(plain) }];

  const useful = modRows.value
    .filter((row) => row.reasons.length)
    .map((row) => ({
      ...plain(row),
      fits: true,
      rank: guideRank(row),
      notes: row.reasons.flatMap((r) =>
        r.kind === "priority" ? [] : [reasonNote(r)],
      ),
    }))
    .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
  const base = rows.value
    .filter((row) => row.fromBase)
    .map((row) => ({
      ...plain(row),
      fits: isGuideBase.value,
      notes: (isGuideBase.value
        ? [{ short: why.value.base, text: t("quality.from_guide_base") }]
        : []) as Note[],
    }));
  const others = modRows.value
    .filter((row) => !row.reasons.length)
    .map((row) => ({ ...plain(row), notes: maybeNotes(row) }));
  const maybe = others.filter((row) => row.notes.length);
  const useless = others.filter((row) => !row.notes.length);
  return [
    { id: "useful", title: t("quality.useful"), rows: useful },
    { id: "base", title: t("quality.from_base"), rows: base },
    { id: "maybe", title: t("quality.maybe.title"), rows: maybe },
    { id: "useless", title: t("quality.useless"), rows: useless },
  ].filter((group) => group.rows.length);
});

/** Com o preço, a faixa do topo já traz a resposta. */
const inDecision = computed(() => props.compact && props.embedded);
const joint = useJointView();
const answeredAbove = computed(() => !!props.embedded && !!joint?.active.value);
const pieceNote = computed(() => uniqueNote.value || otherPieceNote.value);
const showHeader = computed(
  () =>
    props.item.isUnidentified ||
    (!inDecision.value && (!answeredAbove.value || !!pieceNote.value)),
);
const relevant = computed(() =>
  relevantMods(groups.value, (row) => row.tiers[0]?.grade),
);
const whyText = (notes: Note[]) =>
  notes
    .map((note) => note.short)
    .filter(Boolean)
    .join(", ");
const showAll = shallowRef(false);
watch(
  () => props.item,
  () => (showAll.value = false),
);
const shownGroups = computed(() =>
  (props.compact && !showAll.value ? relevant.value.groups : groups.value).map(
    (group) => ({
      ...group,
      // O que não serve só precisa do nome: a nota do tier está em "Tiers e valores".
      line:
        group.id === "useless" && !props.compact
          ? group.rows.map((row) => row.label).join("; ")
          : "",
    }),
  ),
);
/** A lista já diz que a base é a do guia. */
const baseSaid = computed(
  () => isGuideBase.value && groups.value.some((group) => group.id === "base"),
);
/** Numa linha só, o lugar no guia e o motivo vão para a dica. */
const rowHint = (row: { rank?: number; notes: Note[] }) =>
  [row.rank && rankHint(row.rank), ...row.notes.map((note) => note.text)]
    .filter(Boolean)
    .join("\n") || undefined;

const fit = computed<FitLevel | undefined>(() => {
  const total = modRows.value.length;
  if (!fitBuild.value || !total) return undefined;
  return fitLevel(usefulCount.value, total);
});
function fitLevel(useful: number, total: number): FitLevel {
  if (useful >= 3 || (useful >= 2 && useful * 2 >= total)) return "good";
  return useful ? "some" : "none";
}

const CRAFTABLE = new Set<ItemRarity>([
  ItemRarity.Normal,
  ItemRarity.Magic,
  ItemRarity.Rare,
]);
const diagnosis = computed(() =>
  diagnoseItem(
    diagnosisItemOf(props.item, catalog.value.tiers),
    fitBuild.value,
    catalog.value,
  ),
);
/** Equipamento normal, mágico ou raro: o que tem valor de base a avaliar. */
const valued = computed(
  () =>
    !props.item.isUnidentified &&
    CRAFTABLE.has(props.item.rarity!) &&
    Boolean(itemSlot(props.item) ?? salvageClass(props.item.category)),
);
/** Só da build: o que um guia ou modelo marca não muda o valor da peça. */
const usefulCount = computed(() =>
  fitBuild.value ? modRows.value.filter((row) => row.reasons.length).length : 0,
);
const RARE_AFFIXES = 3;
/** Afixos livres para um raro (normal e mágico contam como raro depois do Regal). */
const openAffixes = computed(() => {
  const { prefixes, suffixes } = diagnosis.value;
  return {
    prefixes: Math.max(0, RARE_AFFIXES - prefixes.used),
    suffixes: Math.max(0, RARE_AFFIXES - suffixes.used),
  };
});
const { value, change, price } = useBaseValue(
  () => props.item,
  () => usefulCount.value,
  () => openAffixes.value,
  () => valued.value,
);
/** Só para peça inacabada, com build escolhida; dá para desligar nas configurações. */
const potential = computed(() => {
  const { tiers } = catalog.value;
  if (
    !getAddonSettings(AppConfig()).priceCheck.showPotential ||
    !fitBuild.value ||
    !tiers ||
    !valued.value ||
    !active.value ||
    props.item.isUnmodifiable
  )
    return undefined;
  return itemPotential({
    item: diagnosisItemOf(props.item, tiers),
    build: fitBuild.value,
    tiers,
    candidate: candidateMods.value,
    current: currentMods.value,
  });
});
const answerInput = computed(() => ({
  potential: potential.value?.beats === true,
  fit: fit.value,
  swap: swap.value,
  build: value.value?.build,
  market: value.value?.market,
}));
const answer = computed(() =>
  value.value || fit.value || swap.value
    ? itemAnswer(answerInput.value)
    : undefined,
);
const answerExplain = computed(() =>
  formatAnswerExplain(
    {
      worn: worn.value,
      wornBy: wornBy.value,
      slotLabel: replacedSlotLabel.value,
      equippedLabel: equippedText.value,
      swap: swap.value,
      comparison: comparison.value,
      rows: comparisonRows.value,
      fromGuide: fromGuide.value,
      potentialBeats: potential.value?.beats === true,
      fitUseful: modRows.value.filter((row) => row.reasons.length).length,
      fitTotal: modRows.value.length,
      guideName: modGuide.value?.name,
    },
    locale.value,
  ),
);
publishTo(
  "answer",
  () =>
    answer.value && {
      key: answer.value.key,
      swap: swap.value,
      worn: worn.value,
      replaces: replacesText.value,
      explain: answerExplain.value,
    },
);
const headline = computed(() => {
  if (!answer.value) return "";
  if (worn.value) return t("quality.replace.worn_headline");
  const name = equippedName.value;
  const key = answer.value.key;
  if (key === "work")
    return name
      ? t("quality.answer.headline.work_named", { name })
      : t("quality.answer.headline.work");
  if (swap.value === "worse" && name) {
    return t(`quality.answer.headline.${key}_named`, { name });
  }
  if (key === "discard" && !swap.value)
    return t("quality.answer.headline.discard_without_swap");
  if (key === "sell" && !swap.value)
    return t("quality.answer.headline.sell_without_swap");
  return t(`quality.answer.headline.${key}`);
});
/**
 * Ao lado do preço esta coluna só responde se a peça serve: vender ou descartar é assunto da faixa do topo
 * e da coluna de venda. Sem build, a conta é a do guia ou modelo.
 */
const shownAnswer = computed(() => {
  if (!props.embedded)
    return (
      answer.value && { tone: answer.value.tone, headline: headline.value }
    );
  if (worn.value) return { tone: "go" as const, headline: headline.value };
  if (swap.value) {
    const { key, tone } = itemAnswer({
      swap: swap.value,
      potential: answerInput.value.potential,
    });
    const name = equippedName.value;
    const named = name && (key === "no_swap" || key === "work");
    return {
      tone,
      headline: t(`quality.answer.headline.${key}${named ? "_named" : ""}`, {
        name: name ?? "",
      }),
    };
  }
  const guide = modGuide.value;
  const total = modRows.value.length;
  if (!total || (!fitBuild.value && !guide?.priorities.length))
    return undefined;
  const useful = modRows.value.filter((row) => row.reasons.length).length;
  const level = fitLevel(useful, total);
  const side = fitBuild.value ? "verdict." : `${guide?.kind}.fit_`;
  return {
    tone: ({ good: "go", some: "maybe", none: "no" } as const)[level],
    headline: t(`quality.${side}${level}`, {
      useful: num(useful),
      total: num(total),
      name: guide?.name ?? "",
    }),
  };
});
const FIT_LEVEL = { good: "good", some: "fair", none: "bad" } as const;
const SWAP_LEVEL = {
  better: "good",
  empty: "good",
  even: "fair",
  worse: "bad",
} as const;
const MARKET_LEVEL = { keep: "good", maybe: "fair", low: "bad" } as const;
const divinesText = usePriceText();
/** Preço que o Ctrl+D já achou para esta peça, no lugar da estimativa. */
const priceText = computed(() =>
  price.value
    ? t("quality.answer.pill.market.seen", [divinesText(price.value.divines)])
    : "",
);
const pills = computed<AnswerPill[]>(() => {
  const levels = {
    build: fit.value && FIT_LEVEL[fit.value],
    swap: swap.value && SWAP_LEVEL[swap.value],
    market: value.value && MARKET_LEVEL[value.value.market],
  };
  const labels = {
    build: fit.value
      ? t("quality.answer.pill.build.useful", {
          count: num(usefulCount.value),
          total: num(modRows.value.length),
        })
      : t(
          build.value
            ? "quality.answer.pill.build.unrated"
            : "quality.answer.pill.build.no_build",
        ),
    swap: t(`quality.answer.pill.swap.${swap.value ?? "unrated"}`),
    market:
      priceText.value ||
      t(`quality.answer.pill.market.${value.value?.market ?? "unrated"}`),
  };
  return (["build", "swap", "market"] as const).map((id) => {
    const hints =
      id === "swap"
        ? [equippedText.value, swap.value ? t("quality.compare.note") : ""]
        : (value.value?.reasons
            .filter((reason) => reason.side === id)
            .map((reason) =>
              t(`quality.value.reason.${reason.key}`, reason.params ?? {}),
            ) ?? []);
    if (id === "build") hints.unshift(buildName.value || t("quality.no_build"));
    if (id !== "swap" && change.value?.[id]) {
      hints.push(
        t(
          change.value[id] > 0
            ? "quality.value.went_up"
            : "quality.value.went_down",
        ),
      );
    }
    return {
      id,
      label: t(`quality.answer.label.${id}`),
      value: labels[id],
      level: levels[id],
      title: hints.filter(Boolean).join("\n"),
    };
  });
});
const next = computed(() => {
  if (
    !valued.value ||
    props.item.isCorrupted ||
    props.item.isUnmodifiable ||
    !worthCrafting(answerInput.value)
  )
    return undefined;
  const first = diagnosis.value.advice[0];
  return first ? stepOf(first, 0) : undefined;
});
/** Os mods a remover já estão na lista de cima: aqui basta dizer quantos são. */
const removesUseless = computed(
  () =>
    diagnosis.value.advice[0]?.kind === "annul" &&
    !!fitBuild.value &&
    !groups.value.some((group) => group.id === "maybe"),
);
const nextText = computed(() =>
  removesUseless.value && next.value
    ? t(
        "quality.next_annul",
        { n: next.value.list.length, total: diagnosis.value.mods.length },
        next.value.list.length,
      )
    : next.value?.text,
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
const compareTitle = computed(() =>
  t(
    fromGuide.value || guideBase.value || guideUnique.value
      ? "quality.compare.guide_title"
      : "quality.compare.short_title",
  ),
);
/** Fica a aba da última vez; se o item não a tem, os mods. */
const savedTab = useToolStorage<Tab>("item-quality-tab", "mods");
const tab = computed<Tab>(() =>
  tabs.value.some(({ value }) => value === savedTab.value)
    ? savedTab.value
    : "mods",
);
const moreSteps = computed(
  () => diagnosis.value.advice.length + diagnosis.value.later.length - 1,
);
const openSlots = computed(() => {
  const { prefixes, suffixes } = diagnosis.value;
  if (!prefixes.max) return "";
  const prefix = prefixes.max - prefixes.used;
  const suffix = suffixes.max - suffixes.used;
  if (!prefix && !suffix) return t("quality.slots_full");
  return t("quality.slots_open", { prefix, suffix });
});

/** Muitas habilidades viram "6 habilidades". */
const GEMS_SHOWN = 2;
function reasonNote(reason: Exclude<FitReason, { kind: "priority" }>): Note {
  const fill = (text: string, n: number) => text.replace("{n}", num(n));
  switch (reason.kind) {
    case "res":
      return {
        short: fill(why.value.res, reason.missing),
        text: t("quality.reason.res", { missing: reason.missing }),
      };
    case "chaos":
      return {
        short: fill(why.value.res, reason.target - reason.value),
        text: t("quality.reason.chaos", {
          value: reason.value,
          target: reason.target,
        }),
      };
    case "pool":
      return { short: why.value.pool, text: t("quality.reason.pool") };
    case "spirit":
      return {
        short: fill(why.value.spirit, reason.missing),
        text: t("quality.reason.spirit", { missing: reason.missing }),
      };
    case "gem-level":
      return {
        short: fill(
          reason.gems.length === 1 ? why.value.skill : why.value.skills_n,
          reason.gems.length,
        ),
        text:
          reason.gems.length > GEMS_SHOWN
            ? t("quality.reason.gem_level_many", { n: reason.gems.length })
            : t("quality.reason.gem_level", { gems: reason.gems.join(", ") }),
      };
  }
}
</script>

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
.ext-quality__gain {
  --gain-align: start;
}
.ext-quality--embedded {
  gap: var(--ext-space-3);
  padding: 0;
  background: none;
}
.ext-quality__header {
  --ext-banner: var(--ext-banner-item-quality);
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
}
.ext-quality__muted {
  margin: 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
  font-weight: normal;
}
.ext-quality__guide-base {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  margin: 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-quality__guide-base .ext-quality__ok {
  color: var(--ext-verdict-run);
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
/* Um quadro só para os grupos: o respiro separa, sem gastar a altura de quatro caixas. */
.ext-quality__groups {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-quality__group {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-1);
}
.ext-quality__details-body {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-3);
}

.ext-quality__group-title {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  margin: 0;
  color: var(--ext-muted);
  font: var(--ext-text-md) var(--ext-font-display);
}
[data-group="useful"] .ext-quality__group-title,
[data-group="useful"] .ext-quality__mark,
[data-group="base"] .ext-quality__ok {
  color: var(--ext-verdict-run);
}
.ext-quality__count {
  color: var(--ext-ink);
}
.ext-quality__list {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-quality__row {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-3);
  font-size: 0.875rem;
  line-height: 1.35;
}
[data-group="maybe"] :is(.ext-quality__group-title, .ext-quality__mark) {
  color: var(--ext-verdict-caution);
}
[data-group="useless"] .ext-quality__row {
  color: var(--ext-muted);
}
.ext-quality__unused {
  margin: 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
  line-height: 1.4;
}
.ext-quality__mark {
  flex: none;
  width: 1rem;
  font-size: 0.75rem;
  text-align: center;
}
.ext-quality__mod {
  flex: 1 1 auto;
  min-width: 0;
}
.ext-quality__mod :deep(.ext-mod-val) {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.ext-quality__kind {
  display: grid;
  flex: none;
  grid-column: 3;
  place-items: center;
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-quality__kind img {
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
}
/* O mod fica com a largura que sobra; motivo, lugar no guia e nota, em coluna, só com a que usam. */
.ext-quality__groups[data-cols] {
  grid-template-columns: 1rem minmax(0, 1fr) repeat(4, auto);
  column-gap: var(--ext-space-3);
}
.ext-quality__groups[data-cols]
  :is(.ext-quality__group, .ext-quality__list, .ext-quality__row) {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
}
.ext-quality__groups[data-cols]
  :is(.ext-quality__group-title, .ext-quality__unused) {
  grid-column: 1 / -1;
}
.ext-quality__groups[data-cols] .ext-quality__mod {
  grid-column: 2;
}
.ext-quality__groups[data-cols] .ext-quality__row {
  align-items: center;
}
.ext-quality__groups[data-cols] .ext-ftier {
  grid-column: 6;
  justify-self: end;
}
.ext-quality__groups[data-cols] :deep(.ext-ftier__grade) {
  justify-content: flex-end;
  width: auto;
}
.ext-quality__why {
  grid-column: 4;
  text-align: center;
  color: var(--ext-muted);
  font-size: 0.8125rem;
  white-space: nowrap;
}
.ext-quality__rank {
  grid-column: 5;
  text-align: center;
  color: var(--ext-gold);
  font-size: 0.8125rem;
  white-space: nowrap;
}
.ext-quality__more {
  align-self: start;
}
.ext-quality__next {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.35;
}
.ext-quality__next img {
  width: 1.75rem;
  height: 1.75rem;
  flex-shrink: 0;
  object-fit: contain;
}
.ext-quality__bullets {
  margin: 0;
  padding-left: 1.25rem;
  color: var(--ext-ink);
  list-style: disc;
  font-size: 0.8125rem;
  line-height: 1.45;
}
.ext-quality__bullets li + li {
  margin-top: var(--ext-space-1);
}
.ext-quality__chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-2);
}
.ext-quality__chip {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  padding: 0 0.375rem;
  border: 1px solid var(--ext-line);
  border-radius: 3px;
  font-size: 0.8125rem;
  cursor: help;
}
.ext-quality__chip img {
  width: 1.125rem;
  height: 1.125rem;
  object-fit: contain;
}

.ext-quality__detail {
  padding: var(--ext-pad-part);
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-quality__compare-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--ext-space-1) var(--ext-space-2);
}
.ext-quality__info {
  color: var(--ext-muted);
  font-size: 0.75rem;
  cursor: help;
}
.ext-quality__coverage {
  margin-inline-start: auto;
}
</style>
