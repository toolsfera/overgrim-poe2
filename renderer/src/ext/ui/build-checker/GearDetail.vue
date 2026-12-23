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
        variant="primary"
        icon="buy"
        class="ext-piece-view__search"
        :label="t('build_checker.gear.search')"
        :hint="t('build_checker.gear.buy_hint')"
        @click="searchMarket"
      />
    </header>

    <!-- O que visto e o que o guia veste, lado a lado. -->
    <div class="ext-piece-view__versus">
      <section class="ext-piece-view__item">
        <header>
          <h4>{{ t("build_checker.gear.mine") }}</h4>
        </header>
        <div>
          <ExtSlot size="4.5rem" :image="piece.icon" icon="armour" />
          <span>
            <strong :data-unique="piece.unique || undefined">{{
              piece.name
            }}</strong>
            <small v-if="piece.english">{{ piece.english }}</small>
            <small v-if="mineNote">{{ mineNote }}</small>
          </span>
        </div>
      </section>
      <ExtIcon name="arrow-right" />
      <section class="ext-piece-view__item" data-goal>
        <!-- Na linha do título, para o texto da peça ficar com a largura toda. -->
        <header>
          <h4>{{ t("build_checker.gear.guide") }}</h4>
          <span v-if="goal?.same" class="ext-piece-view__ok">
            <ExtIcon name="check" />
            {{ t("build_checker.gear.same") }}
          </span>
          <BuyButton
            v-else-if="goal && !goal.outgrown"
            :item="goal.ref"
            :kind="goal.unique ? 'unique' : 'base'"
            :label="t('build_checker.gear.buy_unique')"
          />
        </header>
        <div v-if="goal">
          <ExtSlot size="4.5rem" :image="goal.icon" icon="armour" />
          <span>
            <strong :data-unique="goal.unique || undefined">{{
              goal.name
            }}</strong>
            <small v-if="goal.english">{{ goal.english }}</small>
            <small v-if="goal.note">{{ goal.note }}</small>
            <small v-if="goal.warn" class="ext-piece-view__warn">{{
              goal.warn
            }}</small>
          </span>
        </div>
        <p v-else>
          {{
            t(
              hasGuide
                ? "build_checker.gear.guide_any"
                : "build_checker.gear.guide_none",
            )
          }}
        </p>
      </section>
    </div>

    <section v-if="lacking.length || having.length">
      <h4>{{ t("build_checker.gear.look") }}</h4>
      <div class="ext-piece-view__mods">
        <div v-if="lacking.length" data-kind="lack">
          <h5>{{ t("build_checker.gear.lack", [lacking.length]) }}</h5>
          <ol>
            <li v-for="mod in lacking" :key="mod.rank">
              <b :title="t('build_checker.gear.rank_hint', [mod.rank])">{{
                mod.rank
              }}</b>
              {{ mod.label }}
            </li>
          </ol>
        </div>
        <div v-if="having.length" data-kind="have">
          <h5>{{ t("build_checker.gear.have", [having.length]) }}</h5>
          <ol>
            <li v-for="mod in having" :key="mod.rank">
              <b :title="t('build_checker.gear.rank_hint', [mod.rank])">{{
                mod.rank
              }}</b>
              {{ mod.label }}
            </li>
          </ol>
        </div>
      </div>
    </section>

    <section>
      <h4>{{ t("build_checker.gear.alternatives") }}</h4>
      <div class="ext-piece-view__options">
        <div>
          <h5>{{ t("build_checker.gear.usable_bases") }}</h5>
          <ul v-if="baseOptions.length">
            <li v-for="option in baseOptions" :key="option.ref">
              <ExtSlot size="2.5rem" :image="option.icon" />
              <span>
                {{ option.name }}
                <small>{{ option.note }}</small>
              </span>
              <BuyButton :item="option.ref" kind="base" />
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
            v-if="openWidget && itemClass"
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
            <li v-for="option in uniqueOptions" :key="option.ref">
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
          <ul v-if="craft.step">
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
          <span class="ext-piece-view__links">
            <ExtButton
              v-if="openWidget && worn"
              small
              variant="ghost"
              icon="craft"
              :label="t('build_checker.gear.workshop')"
              @click="openWorkshop"
            />
            <ExtButton
              v-if="openWidget && modsBase"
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
    </section>

    <section v-if="category && searches" ref="market">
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
  english: string;
  icon?: string;
  unique: boolean;
}
export default { name: "ExtGearDetail" };
</script>

<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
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
import {
  localBaseName,
  localUniqueName,
} from "../../adapters/ee2-data/known-uniques";
import { categoryOfBase } from "../../adapters/ee2-item/item-slot";
import { ExtBadge, ExtButton, ExtIcon, ExtSlot } from "../components";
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
  return row.value.better.length ? text("base") : text("good");
});

const STATS = ["dps", "armour", "evasion", "energyShield"] as const;
/** "Escudo de energia 68", ou o implícito quando a base não tem número próprio. */
function statsText(base: BaseItem): string {
  const parts = STATS.filter((k) => base.stats[k]).map(
    (k) =>
      `${t(`reference.bases.stat.${k}`)} ${formatNumber(base.stats[k]!, locale.value)}`,
  );
  return parts.length
    ? parts.join(", ")
    : base.implicits.map((line) => tierModText(line).text).join(", ");
}
const levelText = (base: BaseItem) =>
  t("build_checker.hints.required", [base.level]);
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
      english: name === guideUnique ? "" : guideUnique,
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
    english: name === guideBase.name ? "" : guideBase.name,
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
    ({ base, gain }) => ({
      ref: base.name,
      name: localBaseName(base.name),
      icon: itemIcon(base.name),
      note: join(
        statsText(base),
        gain
          ? t("build_checker.gear.gain", [formatNumber(gain, locale.value)])
          : "",
        levelText(base),
      ),
    }),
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
.ext-piece-view {
  --state: var(--ext-verdict-caution);
  container-type: inline-size;
  display: grid;
  gap: calc(var(--ext-space-4) * 1.5);
  min-width: 0;
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-piece-view[data-gear="empty"],
.ext-piece-view[data-gear="replace"] {
  --state: var(--ext-verdict-skip);
}
.ext-piece-view[data-gear="good"] {
  --state: var(--ext-verdict-run);
}
.ext-piece-view h3,
.ext-piece-view h4,
.ext-piece-view h5,
.ext-piece-view p {
  margin: 0;
}
.ext-piece-view h3 {
  color: var(--ext-gold);
  font: normal var(--ext-text-hero) var(--ext-font-display);
}
.ext-piece-view h4 {
  margin-bottom: var(--ext-space-3);
  color: var(--ext-ink);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-piece-view h5 {
  color: var(--ext-ink);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-piece-view small {
  display: block;
  color: var(--ext-muted);
  font-size: 0.875rem;
  line-height: 1.5;
  font-weight: normal;
}
.ext-piece-view [data-unique] {
  color: var(--ext-rarity-unique);
}
.ext-piece-view__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-3);
}
.ext-piece-view__head p {
  font-size: 1rem;
}

.ext-piece-view__versus {
  display: grid;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-piece-view__versus > i {
  color: var(--ext-gold);
  font-size: 1.25rem;
  text-align: center;
  transform: rotate(90deg);
}
.ext-piece-view__item {
  height: 100%;
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-piece-view__item h4 {
  color: var(--ext-ink);
  font-size: 0.9375rem;
}
.ext-piece-view__item > div {
  display: flex;
  align-items: center;
  gap: var(--ext-space-4);
}
.ext-piece-view__item > div > span:not(.ext-slot) {
  flex: 1;
  min-width: 0;
}
.ext-piece-view__item strong {
  font-size: 1.125rem;
}
.ext-piece-view .ext-piece-view__warn {
  color: var(--ext-verdict-caution);
}
.ext-piece-view__item header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
  min-height: 1.75rem;
  margin-bottom: var(--ext-space-2);
}
.ext-piece-view__item header h4 {
  margin: 0;
}
.ext-piece-view__ok {
  color: var(--ext-verdict-run);
  font-size: 0.9375rem;
}

.ext-piece-view__mods,
.ext-piece-view__options {
  display: grid;
  gap: var(--ext-space-3);
}
.ext-piece-view__mods > div,
.ext-piece-view__options > div {
  display: grid;
  align-content: start;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-piece-view__mods [data-kind="lack"] {
  --side: var(--ext-verdict-skip);
}
.ext-piece-view__mods [data-kind="have"] {
  --side: var(--ext-verdict-run);
}
.ext-piece-view__mods > [data-kind] {
  border-color: color-mix(in srgb, var(--side) 40%, var(--ext-bg));
  background: color-mix(in srgb, var(--side) 9%, var(--ext-bg));
}
.ext-piece-view__mods h5 {
  color: var(--side);
}
.ext-piece-view__mods ol,
.ext-piece-view__options ul {
  display: grid;
  align-content: start;
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-piece-view__mods li {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  font-size: 1rem;
}
/* A ordem de importância do guia. */
.ext-piece-view__mods b {
  flex: none;
  width: 1rem;
  color: var(--side);
  font-weight: normal;
  text-align: center;
}
.ext-piece-view__options > div {
  display: flex;
  flex-direction: column;
}
.ext-piece-view__options p {
  color: var(--ext-muted);
}
.ext-piece-view__options li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-piece-view__options li > span:nth-child(2) {
  flex: 1;
  min-width: 0;
}
.ext-piece-view__options > div > .ext-button,
.ext-piece-view__links {
  align-self: start;
  margin-top: auto;
}
/* O único dourado cheio da tela: é o que se faz depois de olhar a peça. */
.ext-piece-view .ext-piece-view__search {
  margin-inline-start: auto;
  padding: var(--ext-space-2) var(--ext-space-4);
  border-color: color-mix(in srgb, var(--ext-gold) 70%, #fff);
  background: linear-gradient(
    color-mix(in srgb, var(--ext-gold) 88%, #fff),
    color-mix(in srgb, var(--ext-gold) 86%, #000)
  );
  color: var(--ext-bg);
  font-size: 1.125rem;
  text-shadow: none;
}
.ext-piece-view .ext-piece-view__search:hover {
  filter: brightness(1.12);
}
.ext-piece-view .ext-piece-view__search :deep(*) {
  color: inherit;
}
@container (min-width: 44rem) {
  .ext-piece-view__versus {
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  }
  .ext-piece-view__versus > i {
    transform: none;
  }
  .ext-piece-view__mods {
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
  }
}
@container (min-width: 62rem) {
  .ext-piece-view__options {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
