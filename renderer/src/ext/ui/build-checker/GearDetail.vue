<template>
  <article class="ext-piece-view" :data-gear="row.gear">
    <header class="ext-piece-view__head">
      <h3>{{ piece.slotName }}</h3>
      <ExtBadge
        :tone="TONE[row.gear]"
        :label="t(`build_checker.gear.state.${row.gear}`)"
      />
      <p>{{ why }}</p>
      <!-- A busca só sai com o clique: cada uma conta no limite do site. -->
      <ExtButton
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
    <div class="ext-duel">
      <section class="ext-duel__side">
        <div class="ext-duel__piece">
          <img v-if="piece.icon" :src="piece.icon" alt="" />
          <ExtSlot v-else size="4.5rem" icon="armour" />
          <div>
            <h4>{{ t("build_checker.gear.mine") }}</h4>
            <strong :data-unique="piece.unique || undefined">{{
              piece.name
            }}</strong>
            <small v-if="mineNote">{{ mineNote }}</small>
          </div>
        </div>
        <template v-if="having.length">
          <h5 data-kind="have">
            {{ t("build_checker.gear.have", [having.length]) }}
          </h5>
          <ol>
            <li v-for="mod in having" :key="mod.rank">
              <b :title="t('build_checker.gear.rank_hint', [mod.rank])">{{
                mod.rank
              }}</b>
              <span>{{ mod.label }}</span>
            </li>
          </ol>
        </template>
      </section>

      <span class="ext-duel__seam" :data-same="goal?.same || undefined">
        <ExtIcon :name="goal?.same ? 'check' : 'arrow-right'" />
      </span>

      <section class="ext-duel__side" data-goal>
        <div class="ext-duel__piece">
          <img v-if="goal?.icon" :src="goal.icon" alt="" />
          <ExtSlot v-else size="4.5rem" icon="armour" />
          <div>
            <h4>{{ t("build_checker.gear.guide") }}</h4>
            <template v-if="goal">
              <strong :data-unique="goal.unique || undefined">{{
                goal.name
              }}</strong>
              <small v-if="goal.note">{{ goal.note }}</small>
              <small v-if="goal.warn" class="ext-duel__warn">{{
                goal.warn
              }}</small>
              <small v-if="goal.same" class="ext-duel__ok">{{
                t("build_checker.gear.same")
              }}</small>
              <BuyButton
                v-else-if="!goal.outgrown"
                :item="goal.ref"
                :kind="goal.unique ? 'unique' : 'base'"
                :label="t('build_checker.gear.buy_unique')"
              />
            </template>
            <small v-else>{{
              t(
                hasGuide
                  ? "build_checker.gear.guide_any"
                  : "build_checker.gear.guide_none",
              )
            }}</small>
          </div>
        </div>
        <template v-if="lacking.length">
          <h5 data-kind="lack">
            {{ t("build_checker.gear.lack", [lacking.length]) }}
          </h5>
          <ol>
            <li v-for="mod in lacking" :key="mod.rank">
              <b :title="t('build_checker.gear.rank_hint', [mod.rank])">{{
                mod.rank
              }}</b>
              <span>{{ mod.label }}</span>
            </li>
          </ol>
        </template>
      </section>
    </div>

    <section
      class="ext-piece-view__meanwhile"
      :aria-label="t('build_checker.gear.alternatives')"
    >
      <div
        :id="alternativesId"
        ref="alternativesPanel"
        class="ext-piece-view__options"
        :data-expanded="alternativesOpen"
      >
        <div>
          <h5>{{ t("build_checker.gear.usable_bases") }}</h5>
          <ul v-if="baseOptions.length">
            <li
              v-for="option in visibleBases"
              :key="option.ref"
              class="ext-piece-view__base"
            >
              <ExtSlot size="2.5rem" :image="option.icon" />
              <span>
                {{ option.name }}
                <small>{{ option.summary }}</small>
              </span>
              <BuyButton :item="option.ref" kind="base" />
              <div
                v-if="
                  alternativesOpen &&
                  (option.lines.length || option.skills.length)
                "
                class="ext-piece-view__base-details"
              >
                <ul v-if="option.lines.length">
                  <li v-for="(line, index) in option.lines" :key="index">
                    {{ line }}
                  </li>
                </ul>
                <ExtFold v-if="option.skills.length" :label="option.skillLabel">
                  <ul class="ext-piece-view__base-skills">
                    <li v-for="skill in option.skills" :key="skill.variant">
                      <span>{{ localGemName(skill.name) }}</span>
                      <small v-if="!option.sharedRange">{{
                        skillLevels(skill.range)
                      }}</small>
                    </li>
                  </ul>
                </ExtFold>
              </div>
            </li>
          </ul>
          <p v-else>
            {{
              t(
                row.current
                  ? "build_checker.gear.base_best"
                  : "build_checker.gear.base_none",
              )
            }}
          </p>
          <ExtButton
            v-if="alternativesOpen && openWidget && itemClass"
            small
            variant="ghost"
            icon="table"
            :label="t('build_checker.gear.bases')"
            :hint="t('build_checker.gear.bases_hint', { slot: piece.slotName })"
            @click="openBases"
          />
        </div>

        <div>
          <h5>{{ t("build_checker.gear.uniques") }}</h5>
          <ul v-if="uniqueOptions.length">
            <li v-for="option in visibleUniques" :key="option.ref">
              <ExtSlot size="2.5rem" :image="option.icon" />
              <span>
                <span data-unique>{{ option.name }}</span>
                <small>{{
                  t(
                    "build_checker.gear.unique_note",
                    { n: option.matches, level: option.level },
                    option.matches,
                  )
                }}</small>
              </span>
              <PriceTag :divines="option.divines" />
              <BuyButton :item="option.ref" kind="unique" />
            </li>
          </ul>
          <p v-else>{{ t("build_checker.gear.uniques_none") }}</p>
        </div>

        <div>
          <h5>{{ t("build_checker.gear.craft") }}</h5>
          <p>{{ craft.verdict }}</p>
          <ul v-if="alternativesOpen && craft.step">
            <li>
              <ExtSlot size="2.5rem" :image="craft.step.icon" icon="craft" />
              <span>
                <small>{{ t("build_checker.gear.craft_step") }}</small>
                {{ craft.step.text }}
                <small v-if="craft.step.list.length">{{
                  craft.step.list.join(", ")
                }}</small>
              </span>
            </li>
          </ul>
          <span
            v-if="alternativesOpen && openWidget"
            class="ext-piece-view__links"
          >
            <ExtButton
              v-if="worn"
              small
              variant="ghost"
              icon="craft"
              :label="t('build_checker.gear.workshop')"
              @click="openWorkshop"
            />
            <ExtButton
              v-if="modsBase"
              small
              variant="ghost"
              icon="list"
              :label="t('build_checker.gear.mods')"
              :hint="
                t('build_checker.gear.mods_hint', { slot: piece.slotName })
              "
              @click="openMods"
            />
          </span>
        </div>
      </div>
      <ExtButton
        v-if="hasMoreAlternatives"
        class="ext-piece-view__options-toggle"
        variant="ghost"
        :aria-controls="alternativesId"
        :aria-expanded="alternativesOpen"
        :label="
          t(
            alternativesOpen
              ? 'build_checker.gear.alternatives_less'
              : 'build_checker.gear.alternatives_more',
          )
        "
        @click="toggleAlternatives"
      />
    </section>

    <section
      v-if="category && searches"
      ref="market"
      class="ext-piece-view__market"
    >
      <h4>{{ t("build_checker.gear.market") }}</h4>
      <GuideUpgradeSearch :key="searches" auto :category="category" />
    </section>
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
import { computed, nextTick, ref, useId } from "vue";
import { ItemCategory } from "@/parser";
import type { EquipmentSlot } from "../../core/build-checker/types";
import { usableBases } from "../../core/build-checker/usable-bases";
import { workshopVerdict } from "../../core/crafting/workshop-verdict";
import type { BaseItem } from "../../core/reference/bases";
import {
  itemIcon,
  tierModText,
  uniqueIcon,
} from "../../adapters/ee2-data/crafting-text";
import { localGemName } from "../../adapters/ee2-data/gem-text";
import {
  localBaseName,
  localUniqueName,
} from "../../adapters/ee2-data/known-uniques";
import { categoryOfBase } from "../../adapters/ee2-item/item-slot";
import { ExtBadge, ExtButton, ExtFold, ExtIcon, ExtSlot } from "../components";
import { useOpenWidget } from "../composables/use-open-widget";
import { showBaseInModsByBase } from "../crafting/mods-by-base-store";
import { formatNumber, useExtI18n } from "../i18n";
import GuideUpgradeSearch from "../pricing/GuideUpgradeSearch.vue";
import PriceTag from "../pricing/PriceTag.vue";
import { plainPriority, usePriorityLabel } from "../pricing/priority-label";
import { showBases } from "../reference/bases-store";
import { useBases } from "../reference/use-worn-bases";
import BuyButton from "../trade/BuyButton.vue";
import { selectedCandidateId } from "../upgrade/upgrade-candidates";
import { useDiagnosis } from "../upgrade/use-diagnosis";
import { useWorkshopSteps } from "../upgrade/workshop-steps";
import { useWornCandidates } from "../upgrade/worn-candidates";
import { selectedBuild } from "./selected-build";
import { useSlotUniques } from "./use-slot-uniques";

/**
 * Uma peça do equipamento, na ordem em que se decide: o que visto, o que o guia veste, que mods
 * olhar, o que serve enquanto isso e a busca no mercado.
 */
const props = defineProps<{ piece: GearPiece; hasGuide?: boolean }>();
const { t, locale } = useExtI18n();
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
  if (gear === "empty") return text("empty");
  if (guideUnique && guideUnique === item?.name) return text("same_unique");
  if (guideUnique)
    return text("unique", { name: localUniqueName(guideUnique) });
  if (outdatedBy !== undefined) return text("old", { n: outdatedBy });
  if (wanted.length)
    return text(gear === "good" ? "mods_good" : "mods", {
      have: matched,
      total: wanted.length,
    });
  const level = props.hasGuide ? "" : "_level";
  return text(`${row.value.better.length ? "base" : "good"}${level}`);
});

const STATS = ["dps", "armour", "evasion", "energyShield"] as const;
const baseStats = (base: BaseItem) =>
  STATS.filter((k) => base.stats[k]).map(
    (k) =>
      `${t(`reference.bases.stat.${k}`)} ${formatNumber(base.stats[k]!, locale.value)}`,
  );
/** "Escudo de energia 68", ou o implícito quando a base não tem número próprio. */
function statsText(base: BaseItem): string {
  const parts = baseStats(base);
  return parts.length
    ? parts.join(", ")
    : base.implicits.map((line) => tierModText(line).text).join(", ");
}
const levelText = (base: BaseItem) =>
  t("build_checker.hints.required", [base.level]);
const skillLevels = (range: string) =>
  t("build_checker.gear.skill_levels", { range: range.replace("-", "–") });
const join = (...parts: string[]) => parts.filter(Boolean).join(" · ");
const mineNote = computed(() => {
  const base = row.value.current;
  return base ? join(statsText(base), levelText(base)) : "";
});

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
      note: guideBase ? join(statsText(guideBase), levelText(guideBase)) : "",
      warn: "",
    };
  }
  if (!guideBase) return undefined;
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
    note: join(statsText(guideBase), levelText(guideBase)),
    warn:
      guideBase.level > level
        ? t("build_checker.gear.too_high", [guideBase.level])
        : outgrown
          ? t("build_checker.gear.outgrown", { name: best.name })
          : "",
  };
});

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

/** Base sem ícone nos dados do jogo ainda não existe na liga. */
const knownBases = computed(() =>
  bases.value.filter(
    (base) => base.type !== itemClass.value || itemIcon(base.name),
  ),
);
const baseOptions = computed(() => {
  const character = selectedBuild.value?.character;
  if (!character) return [];
  return usableBases(row.value, knownBases.value, character).map(
    ({ base, gain }) => {
      const summary = join(
        gain
          ? t("build_checker.gear.gain", [formatNumber(gain, locale.value)])
          : "",
        levelText(base),
      );
      const stats = baseStats(base);
      const implicits = [];
      const skills = [];
      for (const implicit of base.implicits) {
        const match =
          /^\{variant:(\d+)\}Grants Skill: Level \(([\d-]+)\) (.+)$/i.exec(
            implicit,
          );
        if (match) {
          const [, variant, range, name] = match;
          skills.push({ variant, range, name });
        } else {
          implicits.push(
            tierModText(implicit.replace(/^\{variant:\d+\}/, "")).text,
          );
        }
      }
      const range = skills[0]?.range;
      const sharedRange =
        range && skills.every((skill) => skill.range === range) ? range : "";
      return {
        ref: base.name,
        name: localBaseName(base.name),
        icon: itemIcon(base.name),
        lines: stats.length ? stats : implicits,
        skills,
        sharedRange,
        skillLabel: join(
          t(
            "build_checker.gear.variant_skills",
            { n: skills.length },
            skills.length,
          ),
          sharedRange ? skillLevels(sharedRange) : "",
        ),
        summary,
      };
    },
  );
});
const uniquesFor = useSlotUniques();
const uniqueOptions = computed(() =>
  itemClass.value
    ? uniquesFor(itemClass.value, [row.value.guideUnique, row.value.item?.name])
    : [],
);

const candidates = useWornCandidates();
const diagnose = useDiagnosis();
const { stepOf } = useWorkshopSteps();
const worn = computed(
  () => candidates.value.find(({ slot }) => slot === row.value.slot)?.candidate,
);
/** Vale craftar a que já visto? A mesma resposta da Oficina, com o primeiro passo. */
const craft = computed(
  (): {
    verdict: string;
    step?: { icon?: string; text: string; list: string[] };
  } => {
    const diagnosis = diagnose(worn.value);
    if (!diagnosis || !worn.value?.diagnosis)
      return { verdict: t("build_checker.gear.craft_none") };
    const own = workshopVerdict(worn.value.diagnosis, diagnosis, true);
    const behind = row.value.gear === "replace";
    const verdict =
      behind && (own === "improve" || own === "done") ? "behind" : own;
    const worth = verdict === "improve" || verdict === "start";
    return {
      verdict: t(`upgrade.workshop.verdict.${verdict}`, {
        useful: diagnosis.mods.filter((mod) => mod.reasons.length).length,
        total: diagnosis.mods.length,
      }),
      step:
        worth && diagnosis.advice.length
          ? stepOf(diagnosis.advice[0], 0)
          : undefined,
    };
  },
);

const modsBase = computed(
  () => baseOptions.value[0]?.ref ?? mainBase.value?.name,
);
const alternativesId = useId();
const alternativesOpen = ref(false);
const alternativesPanel = ref<HTMLElement | null>(null);
const visibleBases = computed(() =>
  alternativesOpen.value ? baseOptions.value : baseOptions.value.slice(0, 1),
);
const visibleUniques = computed(() =>
  alternativesOpen.value
    ? uniqueOptions.value
    : uniqueOptions.value.slice(0, 1),
);
const hasMoreAlternatives = computed(
  () =>
    baseOptions.value.some(
      ({ lines, skills }) => lines.length || skills.length,
    ) ||
    baseOptions.value.length > 1 ||
    uniqueOptions.value.length > 1 ||
    Boolean(
      craft.value.step ||
      (openWidget && (itemClass.value || worn.value || modsBase.value)),
    ),
);
function toggleAlternatives() {
  if (alternativesOpen.value && alternativesPanel.value)
    alternativesPanel.value.scrollTop = 0;
  alternativesOpen.value = !alternativesOpen.value;
}

/** Quantas vezes a pessoa clicou em buscar; zero não mostra nada. */
const searches = ref(0);
const market = ref<HTMLElement | null>(null);
function searchMarket() {
  searches.value += 1;
  nextTick(() =>
    market.value?.scrollIntoView({ block: "start", behavior: "smooth" }),
  ).catch(() => undefined);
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
/* Uma superfície só, de ponta a ponta: as partes se separam pelo tom, sem caixa solta. */
.ext-piece-view {
  container-type: inline-size;
  align-content: start;
  display: grid;
  min-width: 0;
  background: color-mix(in srgb, var(--ext-bg) 72%, var(--ext-panel));
}
.ext-piece-view :is(h3, h4, h5, p) {
  margin: 0;
}
.ext-piece-view h3 {
  flex: none;
  color: var(--ext-gold);
  font: normal var(--ext-text-hero) var(--ext-font-display);
}
.ext-piece-view h4 {
  color: var(--ext-muted);
  font: normal var(--ext-text-sm) var(--ext-font-body);
}
.ext-piece-view h5 {
  color: var(--ext-ink);
  font: normal var(--ext-text-lg) var(--ext-font-display);
}
.ext-piece-view small {
  display: block;
  color: var(--ext-muted);
  font-size: 0.875rem;
  font-weight: normal;
  line-height: 1.5;
  text-wrap: pretty;
}
.ext-piece-view [data-unique] {
  color: var(--ext-rarity-unique);
}
.ext-piece-view__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-3);
  padding: var(--ext-pad-box);
}
/* O motivo tem espaço para quebrar antes de disputar largura com a busca. */
.ext-piece-view__head p {
  flex: 1 1 15rem;
  font-size: 1rem;
}
.ext-piece-view__search {
  flex: none;
}
.ext-piece-view__market {
  padding: var(--ext-pad-box);
}

/* --- Duelo --- */
.ext-duel {
  position: relative;
  display: grid;
}
.ext-duel__side {
  display: grid;
  align-content: start;
  gap: var(--ext-space-2);
  min-width: 0;
  padding: var(--ext-pad-box);
}
/* Empilhado, a emenda cai no eixo das artes: cada lado abre espaço para ela não cobrir texto. */
.ext-duel__side:not([data-goal]) {
  padding-block-end: 1.75rem;
}
.ext-duel__side[data-goal] {
  padding-block-start: 1.75rem;
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--ext-bronze) 20%, transparent),
    transparent 85%
  );
}
.ext-duel__piece {
  display: flex;
  align-items: center;
  gap: var(--ext-space-4);
}
.ext-duel__piece > div {
  flex: 1;
  min-width: 0;
}
.ext-duel__piece > div > .ext-buy {
  margin-top: var(--ext-space-1);
}
/* As artes do jogo são escuras: clareia para a peça sair do fundo. */
.ext-duel__piece > img {
  flex: none;
  width: 5rem;
  height: 5rem;
  object-fit: contain;
  filter: brightness(1.35) drop-shadow(0 4px 10px rgb(0 0 0 / 0.8));
}
.ext-duel__piece strong {
  color: var(--ext-ink);
  font-size: 1.125rem;
}
.ext-piece-view .ext-duel__warn {
  color: var(--ext-verdict-caution);
}
.ext-piece-view .ext-duel__ok {
  color: var(--ext-verdict-run);
}
.ext-duel h5[data-kind="have"] {
  color: var(--ext-verdict-run);
}
.ext-duel h5[data-kind="lack"] {
  color: var(--ext-verdict-skip);
}
.ext-duel ol {
  display: grid;
  gap: var(--ext-space-1);
  margin: 0;
  padding: 0;
  font-size: 0.9375rem;
  list-style: none;
}
.ext-duel li {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
}
/* A ordem de importância do guia. */
.ext-duel li b {
  flex: none;
  width: 1rem;
  color: var(--ext-muted);
  font-weight: normal;
  text-align: center;
}
.ext-duel__seam {
  z-index: 1;
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  margin: -1.25rem 0 -1.25rem calc(var(--ext-space-3) + 1.25rem);
  border: 1px solid var(--ext-bronze);
  border-radius: 50%;
  background: var(--ext-bg);
  color: var(--ext-gold);
}
.ext-duel__seam:not([data-same]) .ext-icon {
  transform: rotate(90deg);
}
.ext-duel__seam[data-same] {
  border-color: var(--ext-verdict-run);
  color: var(--ext-verdict-run);
}

/* --- O que serve enquanto isso --- */
.ext-piece-view__meanwhile {
  background: color-mix(in srgb, var(--ext-ink) 4%, transparent);
}
.ext-piece-view__options {
  display: grid;
  align-items: start;
  gap: var(--ext-space-4);
  padding: var(--ext-pad-box);
}
.ext-piece-view__options[data-expanded="true"] {
  max-block-size: 26rem;
  overflow: auto;
}
.ext-piece-view__options > div {
  display: grid;
  align-content: start;
  gap: var(--ext-space-2);
  min-width: 0;
}
.ext-piece-view__options h5 {
  color: var(--ext-muted);
  font-size: var(--ext-text-md);
}
.ext-piece-view__options ul {
  display: grid;
  align-content: start;
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-piece-view .ext-piece-view__options-toggle {
  width: 100%;
}
.ext-piece-view__options p {
  color: var(--ext-muted);
}
.ext-piece-view__options li {
  display: flex;
  align-items: flex-start;
  gap: var(--ext-space-2);
}
.ext-piece-view__options li > span:nth-child(2) {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
.ext-piece-view__options .ext-piece-view__base {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
}
.ext-piece-view__base-details {
  grid-column: 1 / -1;
  display: grid;
  gap: var(--ext-space-2);
  padding: var(--ext-space-2);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-piece-view__base-details > ul {
  gap: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-piece-view__base-skills li {
  align-items: baseline;
  justify-content: space-between;
}
.ext-piece-view__base-skills li small {
  flex: none;
}
.ext-piece-view__options > div > .ext-button {
  justify-self: start;
}
.ext-piece-view__links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-1);
}
/* Com largura, frente a frente: a minha se lê de fora para dentro e as artes se encontram no meio. */
@container (min-width: 44rem) {
  .ext-duel {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .ext-duel__side:not([data-goal]) {
    padding: var(--ext-space-4) 2.75rem var(--ext-space-4) var(--ext-space-4);
    background: linear-gradient(
      90deg,
      transparent 40%,
      color-mix(in srgb, var(--ext-ink) 5%, transparent)
    );
    text-align: end;
  }
  .ext-duel__side[data-goal] {
    padding: var(--ext-space-4) var(--ext-space-4) var(--ext-space-4) 2.75rem;
    background: linear-gradient(
      90deg,
      color-mix(in srgb, var(--ext-bronze) 22%, transparent),
      transparent 75%
    );
  }
  .ext-duel__piece {
    min-height: 6.5rem;
  }
  .ext-duel__piece > img {
    width: 6.5rem;
    height: 6.5rem;
  }
  .ext-duel__side:not([data-goal]) :is(.ext-duel__piece, li) {
    flex-direction: row-reverse;
  }
  .ext-duel__seam {
    position: absolute;
    top: calc(var(--ext-space-4) + 3.25rem);
    left: 50%;
    margin: 0;
    transform: translate(-50%, -50%);
  }
  .ext-duel__seam:not([data-same]) .ext-icon {
    transform: none;
  }
  .ext-piece-view__options {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
