<template>
  <article class="ext-piece-view" :data-gear="row.gear">
    <header class="ext-piece-view__head">
      <h3>{{ piece.slotName }}</h3>
      <AppBadge
        :tone="TONE[row.gear]"
        :label="t(`build_checker.gear.state.${row.gear}`)"
      />
      <p>{{ why }}</p>
      <!-- A busca só sai com o clique: cada uma conta no limite do site. -->
      <AppButton
        v-if="category"
        variant="cta"
        icon="search"
        class="ext-piece-view__search"
        :label="t('build_checker.gear.search')"
        :hint="t('build_checker.gear.buy_hint')"
        @click="searchMarket"
      />
    </header>

    <!-- A minha peça contra a do guia, cada uma com os mods do lado dela. -->
    <AppCompareCard :mine="minePiece" :goal="goalPiece" :same="goal?.same">
      <template #mine>
        <p v-if="!having.length && mods.length" class="ext-piece-view__none">
          {{ t("build_checker.gear.have_none", mods.length) }}
        </p>
        <PieceMods v-else side="have" :mods="having" />
      </template>
      <template #goal-note>
        <small v-if="goal?.warn" class="ext-piece-view__warn">{{
          goal.warn
        }}</small>
        <small v-if="goal?.same" class="ext-piece-view__ok">{{
          t("build_checker.gear.same")
        }}</small>
        <BuyButton
          v-else-if="goal && !goal.outgrown"
          :item="goal.ref"
          :kind="goal.unique ? 'unique' : 'base'"
          :label="t('build_checker.gear.buy_unique')"
        />
      </template>
      <template #goal><PieceMods side="lack" :mods="lacking" /></template>
    </AppCompareCard>

    <GearAlternatives
      :slot-name="piece.slotName"
      :has-current="!!row.current"
      :base-options="baseOptions"
      :unique-options="uniqueOptions"
      :craft="craft"
      :can-open="!!openWidget"
      :can-list-bases="!!(openWidget && itemClass)"
      :can-workshop="!!worn"
      :can-list-mods="!!modsBase"
      @open-bases="openBases"
      @open-workshop="openWorkshop"
      @open-mods="openMods"
    />
  </article>
</template>

<script lang="ts">
import type { GearRow, GearState } from "../../core/build-checker/gear-report";

export interface GearPiece {
  row: GearRow;
  slotName: string;
  name: string;
  icon?: string;
  unique: boolean;
}
export default { name: "ExtGearDetail" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { ItemCategory } from "@/parser";
import type { EquipmentSlot } from "../../core/build-checker/types";
import {
  itemIcon,
  tierModText,
  uniqueIcon,
} from "../../adapters/ee2-data/crafting-text";
import {
  localBaseName,
  localUniqueName,
} from "../../adapters/ee2-data/known-uniques";
import { categoryOfBase } from "../../adapters/ee2-item/item-slot";
import { AppBadge, AppButton, AppCompareCard } from "../components";
import type { DuelPiece } from "../components/patterns/AppCompareCard.vue";
import { useOpenWidget } from "../composables/use-open-widget";
import { showBaseInModsByBase } from "../crafting/mods-by-base-store";
import { useExtI18n } from "../i18n";
import { plainPriority, usePriorityLabel } from "../pricing/priority-label";
import { showBases } from "../reference/bases-store";
import { useBases } from "../reference/use-worn-bases";
import BuyButton from "../trade/BuyButton.vue";
import { openTradeDialog } from "../trade/trade-store";
import { selectedCandidateId } from "../upgrade/upgrade-candidates";
import GearAlternatives from "./GearAlternatives.vue";
import PieceMods from "./PieceMods.vue";
import { selectedBuild } from "./selected-build";
import { joinNote, useGearBaseText } from "./use-gear-base-text";
import { useGearCraft } from "./use-gear-craft";
import { useGearOptions } from "./use-gear-options";

/**
 * Uma peça do equipamento, na ordem em que se decide: o que visto, o que o guia veste, que mods
 * olhar, o que serve enquanto isso e a busca no mercado.
 */
const props = defineProps<{ piece: GearPiece; hasGuide?: boolean }>();
const { t } = useExtI18n();
const { statsText, levelText } = useGearBaseText();
const openWidget = useOpenWidget();
const priorityLabel = usePriorityLabel();
const { bases } = useBases();
const row = computed(() => props.piece.row);

const TONE: Record<GearState, "bad" | "warn" | "good"> = {
  empty: "bad",
  replace: "bad",
  improve: "warn",
  good: "good",
};
const SLOT_CATEGORY: Partial<Record<EquipmentSlot, ItemCategory>> = {
  helmet: ItemCategory.Helmet,
  body: ItemCategory.BodyArmour,
  gloves: ItemCategory.Gloves,
  boots: ItemCategory.Boots,
  amulet: ItemCategory.Amulet,
  ring1: ItemCategory.Ring,
  ring2: ItemCategory.Ring,
  belt: ItemCategory.Belt,
};

/** A base da peça vestida; numa única, a base em que ela vem. */
const wornBase = computed(
  () =>
    row.value.current ??
    bases.value.find((base) => base.name === row.value.item?.baseType),
);
const mainBase = computed(() => row.value.guideBase ?? wornBase.value);
const itemClass = computed(() => mainBase.value?.type);
const category = computed(
  () =>
    SLOT_CATEGORY[row.value.slot] ??
    (categoryOfBase(mainBase.value?.name ?? "") as ItemCategory | undefined),
);

/** Uma frase só, dizendo o motivo da cor. */
const why = computed(() => {
  const { gear, item, guideUnique, outdatedBy, wanted, matched } = row.value;
  const text = (key: string, args = {}) =>
    t(`build_checker.gear.reason.${key}`, args);

  if (gear === "empty") {
    return text("empty");
  }

  if (guideUnique && guideUnique === item?.name) {
    return text("same_unique");
  }

  if (guideUnique) {
    return text("unique", { name: localUniqueName(guideUnique) });
  }

  if (outdatedBy !== undefined) {
    return text("old", { n: outdatedBy });
  }

  if (wanted.length) {
    return text(gear === "good" ? "mods_good" : "mods", {
      have: matched,
      total: wanted.length,
    });
  }

  const level = props.hasGuide ? "" : "_level";
  return text(`${row.value.better.length ? "base" : "good"}${level}`);
});

const mineNote = computed(() => {
  const base = row.value.current;
  return base ? joinNote(statsText(base), levelText(base)) : "";
});

const { baseOptions, uniqueOptions } = useGearOptions(row, itemClass, bases);
const { worn, craft } = useGearCraft(row);

/** Base de guia de nível baixo: muito abaixo do personagem, já existe coisa melhor. */
const OUTGROWN_LEVELS = 10;
const goal = computed(() => {
  const { guideUnique, guideBase, item } = row.value;
  const level = selectedBuild.value?.character.level ?? 0;

  if (guideUnique) {
    const name = localUniqueName(guideUnique);
    return {
      ref: guideUnique,
      name,
      icon: uniqueIcon(guideUnique),
      unique: true,
      same: item?.name === guideUnique,
      outgrown: false,
      note: guideBase
        ? joinNote(statsText(guideBase), levelText(guideBase))
        : "",
      warn: "",
    };
  }

  if (!guideBase) {
    return undefined;
  }

  const name = localBaseName(guideBase.name);
  const best = baseOptions.value[0];
  const outgrown = !!best && level - guideBase.level >= OUTGROWN_LEVELS;
  return {
    outgrown,
    ref: guideBase.name,
    name,
    icon: itemIcon(guideBase.name),
    unique: false,
    same: row.value.current?.name === guideBase.name,
    note: joinNote(statsText(guideBase), levelText(guideBase)),
    warn:
      guideBase.level > level
        ? t("build_checker.gear.too_high", [guideBase.level])
        : outgrown
          ? t("build_checker.gear.outgrown", { name: best.name })
          : "",
  };
});

const minePiece = computed((): DuelPiece => ({
  label: t("build_checker.gear.mine"),
  name: props.piece.name,
  image: props.piece.icon,
  note: mineNote.value,
  unique: props.piece.unique,
}));
const goalPiece = computed((): DuelPiece => ({
  label: t("build_checker.gear.guide"),
  name: goal.value?.name ?? "",
  image: goal.value?.icon,
  note:
    goal.value?.note ??
    t(`build_checker.gear.guide_${props.hasGuide ? "any" : "none"}`),
  unique: goal.value?.unique,
}));

/** O que já tem mostra o número da peça; o que falta, só o nome do mod. */
const mods = computed(() =>
  row.value.wanted.map((mod, index) => ({
    rank: index + 1,
    ok: mod.have.length > 0,
    label: mod.have.length
      ? mod.have.map((line) => tierModText(line).text).join(", ")
      : plainPriority(priorityLabel(mod.priority)),
  })),
);
const lacking = computed(() => mods.value.filter((mod) => !mod.ok));
const having = computed(() => mods.value.filter((mod) => mod.ok));

const modsBase = computed(
  () => baseOptions.value[0]?.ref ?? mainBase.value?.name,
);

/** Quantas vezes a pessoa clicou em buscar; zero não mostra nada. */
function searchMarket() {
  openTradeDialog({
    kind: "slot",
    category: category.value!,
    title: props.piece.slotName,
  });
}

function openBases() {
  showBases(itemClass.value!);
  openWidget?.("ext-bases");
}

function openMods() {
  showBaseInModsByBase(modsBase.value!);
  openWidget?.("ext-mods-by-base");
}

function openWorkshop() {
  selectedCandidateId.value = worn.value!.id;
  openWidget?.("ext-upgrade");
}
</script>

<style scoped>
.ext-piece-view {
  container-type: inline-size;
  align-content: stretch;
  display: grid;
  grid-template-rows: auto auto 1fr;
  min-width: 0;
}
.ext-piece-view :is(h3, h4, h5, p) {
  margin: 0;
}
.ext-piece-view h3 {
  flex: none;
  color: var(--ext-gold);
  font: normal var(--ext-text-hero) var(--ext-font-display);
}
.ext-piece-view__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-3);
  padding: var(--ext-pad-part);
}
/* O motivo tem espaço para quebrar antes de disputar largura com a busca. */
.ext-piece-view__head p {
  flex: 1 1 15rem;
  font-size: 1rem;
}
.ext-piece-view__search {
  flex: none;
}
.ext-piece-view__none {
  color: var(--ext-muted);
}
.ext-piece-view__warn {
  color: var(--ext-verdict-caution);
}
.ext-piece-view__ok {
  color: var(--ext-verdict-run);
}
.ext-piece-view :is(.ext-piece-view__warn, .ext-piece-view__ok) {
  font-size: var(--ext-text-md);
  line-height: 1.5;
}
</style>
