<template>
  <div class="ext-gemc">
    <GemStatusBar
      :capacity="capacity"
      :low="lowGems.length"
      :level="lowExpected"
    />

    <!-- As habilidades da coluna esquerda do jogo, com o que falta em cada uma. -->
    <div v-if="chips.length" class="ext-gemc__chips">
      <button
        v-for="chip in chips"
        :key="chip.key"
        type="button"
        class="ext-chip ext-gemc__chip"
        :aria-pressed="active?.key === chip.key"
        :data-hud-act="`skill:${chip.key}`"
        :title="[chip.english, chip.note].filter(Boolean).join(' · ')"
        @click="emit('select-skill', chip.key)"
      >
        <ExtIcon v-if="chip.kind === 'priority'" name="star" />
        <img v-else-if="chip.icon" :src="chip.icon" alt="" draggable="false" />
        <span>{{ chip.name }}</span>
        <small v-if="chip.count">{{ chip.count }}</small>
        <ExtIcon
          v-else-if="chip.kind === 'outside'"
          :name="chip.card?.fromItem ? 'info' : 'warning'"
        />
      </button>
    </div>

    <section v-if="active" class="ext-gemc__card">
      <header>
        <h4>
          {{
            active.kind === "priority"
              ? t("build_checker.gems.cut.priority_title")
              : active.name
          }}
        </h4>
        <span>{{ active.note }}</span>
      </header>

      <template v-if="active.kind === 'outside'">
        <ExtButton
          small
          :label="t('build_checker.gems.outside.accept')"
          :data-hud-act="`accept:${active.skillId}`"
          @click="acceptOutsideSkill(active.skillId)"
        />
      </template>
      <p v-else-if="active.kind === 'missing'" class="ext-gemc__note">
        {{ t("build_checker.gems.get_skill") }} {{ active.card?.becomes }}
      </p>

      <ol v-if="rows.length" class="ext-gemc__rows">
        <li
          v-for="row in rows"
          :key="row.key"
          :data-selected="focused?.key === row.key || undefined"
          :data-waiting="(row.mark && isSwapPending(row.mark)) || undefined"
        >
          <GemSwapLine
            hit
            v-bind="row.line"
            :data-hud-act="`focus:${row.key}`"
            @click="emit('focus-step', row.key)"
          >
            <template v-if="active.kind === 'priority'" #before>
              <span class="ext-gemc__skill"
                ><img
                  v-if="row.skill.icon"
                  :src="row.skill.icon"
                  alt=""
                  draggable="false"
                />{{ row.skill.name }}</span
              >
            </template>
            <template v-if="row.gem.tier" #meta>
              <span>{{ shortLevel(row.gem.tier) }}</span>
            </template>
          </GemSwapLine>
          <GemCopyButton
            v-if="!row.line.leaving"
            :name="row.gem.cutName"
            :hint="row.gem.english"
          />
          <SwapTick v-if="row.mark" :mark="row.mark" />
        </li>
      </ol>
    </section>

    <p v-else class="ext-gemc__empty">
      <ExtIcon name="check" />
      {{ t("build_checker.gems.pinned_done") }}
    </p>

    <!-- A gema em foco: o que faz, onde se corta e o nome para colar na busca do jogo. -->
    <section v-if="tip" class="ext-gemc__tip">
      <img v-if="tip.icon" :src="tip.icon" alt="" draggable="false" />
      <div>
        <strong :title="tip.english">{{ tip.name }}</strong>
        <p v-if="tip.description">{{ tip.description }}</p>
        <small v-if="tip.groups && tip.tier">{{
          t("build_checker.gems.cut.cut_in", {
            groups: tip.groups,
            level: t("build_checker.gems.cut_level", [tip.tier]),
          })
        }}</small>
      </div>
      <GemCopyButton
        v-if="tip.cuttable"
        :name="tip.cutName"
        :label="t('build_checker.gems.copy_name')"
        :hint="tip.english"
      />
    </section>

    <div v-if="pobOpen && active" class="ext-gemc__box">
      <p v-if="pobMessage" class="ext-gemc__note">{{ pobMessage }}</p>
      <ul v-else class="ext-gemc__rows">
        <li v-for="item in pobState.items" :key="item.name">
          <GemSwapLine
            :name="item.label"
            :english="item.english"
            :icon="item.icon"
            :why="shortLevel(item.tier)"
            :gain="gainOf({ damage: item.gain, life: 0 })"
            :flags="[]"
          />
          <GemCopyButton :name="item.label" :hint="item.english" />
        </li>
      </ul>
    </div>

    <!-- Outra habilidade fora do guia, enquanto se olha a escolhida. -->
    <div v-if="otherOutside" class="ext-gemc__box ext-gemc__other">
      <img
        v-if="otherOutside.icon"
        :src="otherOutside.icon"
        alt=""
        draggable="false"
      />
      <span>
        {{ otherOutside.name }}
        <small>{{
          t(
            otherOutside.fromItem
              ? "build_checker.gems.outside.item_tag"
              : "build_checker.gems.outside.heading",
          )
        }}</small>
      </span>
      <ExtButton
        small
        variant="ghost"
        :label="t('build_checker.gems.outside.accept')"
        :data-hud-act="`accept:${otherOutside.skillId}`"
        @click="acceptOutsideSkill(otherOutside.skillId)"
      />
    </div>

    <p v-if="notesOpen && plainNotes" class="ext-gemc__box ext-gemc__notes">
      {{ plainNotes }}
    </p>

    <footer class="ext-gemc__foot">
      <ExtButton
        v-if="active && (active.kind === 'todo' || active.kind === 'outside')"
        small
        variant="ghost"
        icon="tip"
        :label="
          t(
            pobOpen
              ? 'build_checker.gems.cut.hide_supports'
              : 'build_checker.gems.cut.best_supports',
          )
        "
        data-hud-act="pob-supports"
        @click="emit('toggle-pob', active.skillId, active.ref)"
      />
      <ExtButton
        v-if="plainNotes"
        small
        variant="ghost"
        icon="book"
        :label="t('build_checker.gems.cut.build_notes')"
        data-hud-act="toggle-notes"
        @click="emit('toggle-notes')"
      />
      <ExtButton
        v-if="acceptedOutsideCount > 0"
        small
        variant="ghost"
        :label="t('build_checker.gems.outside.restore', acceptedOutsideCount)"
        data-hud-act="restore-outside"
        @click="restoreAllOutside()"
      />
      <span v-if="nextStage">
        {{ t("build_checker.gems.cut.next_stage", [nextStage]) }}
      </span>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from "vue";
import { nextGemStageLevel } from "../../core/build-checker/gem-overlay";
import { markupToPlainText } from "../../core/build-plan/markup";
import type { BuildPlan, PlannedGem } from "../../core/build-plan/types";
import type { Finding } from "../../core/build-checker/fundamentals";
import type { CharacterSnapshot } from "../../core/build-checker/types";
import type { Gem } from "../../core/reference/gems";
import { ExtButton, ExtIcon } from "../components";
import { useExtI18n } from "../i18n";
import GemCopyButton from "./GemCopyButton.vue";
import GemStatusBar from "./GemStatusBar.vue";
import GemSwapLine from "./GemSwapLine.vue";
import SwapTick from "./SwapTick.vue";
import {
  acceptedOutsideCount,
  acceptOutsideSkill,
  restoreAllOutside,
} from "./accepted-outside-store";
import { isSwapPending, type SwapMark } from "./gem-swaps-store";
import {
  useGemLine,
  type GemCard,
  type GemLine,
  type GemStepView,
} from "./use-gem-line";
import { useGemPlan } from "./use-gem-plan";

export interface PobSupportItem {
  name: string;
  label: string;
  english?: string;
  icon?: string;
  gain: number;
  tier?: number;
}

export interface PobSupportsState {
  loading: boolean;
  error: boolean;
  items: PobSupportItem[];
}

/** O que falta fazer ao lado da tela de Lapidação: uma habilidade por vez, ou as trocas que mais valem. */
const props = defineProps<{
  character: CharacterSnapshot;
  findings: Finding[];
  gems: Gem[];
  guideGems?: PlannedGem[];
  plan?: BuildPlan;
  selectedKey: string;
  focusedStepKey: string;
  pobOpen: boolean;
  pobState: PobSupportsState;
  notesOpen: boolean;
}>();

const emit = defineEmits<{
  (e: "select-skill" | "focus-step", key: string): void;
  (e: "toggle-pob", skillId: string, skillRef: string): void;
  (e: "toggle-notes"): void;
  (
    e: "active-target",
    target: { skillId: string; skillRef: string } | null,
  ): void;
}>();

const { t } = useExtI18n();
const { gainOf, lineOf, shortLevel } = useGemLine();
const { todo, outsideCards, capacity, lowGems, lowExpected } =
  useGemPlan(props);

type OutsideCard = (typeof outsideCards.value)[number];
type GemInfo = Pick<
  GemCard,
  "name" | "english" | "icon" | "description" | "groups" | "tier" | "cutName"
>;

/** Uma linha da lista: a troca, de que habilidade ela é e quanto ela pesa na fila. */
interface Row {
  key: string;
  skill: { name: string; icon?: string };
  line: GemLine;
  gem: GemInfo;
  mark?: SwapMark;
  score: number;
}

const PRIORITY_KEY = "__priority__";
/** Até oito cabem inteiras; passou disso, as seis primeiras. */
const PRIORITY_ALL = 8;
const PRIORITY_MAX = 6;
const ACTION_WEIGHT: Record<GemStepView["kind"], number> = {
  add: 3,
  swap: 2,
  upgrade: 1,
  remove: 0,
};

/** O que não faz nada hoje vem primeiro; o que o jogo nem deixa ligar, por último. */
const scoreOf = (step: GemStepView) =>
  (step.incompatibleGuide ? -1000 : 0) +
  (step.useless ? 1000 : 0) +
  (step.gain ? step.gain.share + step.gain.life : 0) +
  ACTION_WEIGHT[step.kind] * 0.01;

const stepRows = (card: GemCard): Row[] =>
  card.steps.map((step) => ({
    key: `${card.key}:${step.take?.ref ?? ""}>${step.put?.ref ?? ""}`,
    skill: card,
    line: lineOf(step),
    gem: step.put ?? step.take!,
    mark: step.mark,
    score: scoreOf(step),
  }));

/** A habilidade que falta entra na fila como uma gema só, na frente de tudo. */
const missingRow = (card: GemCard): Row => ({
  key: `miss-${card.key}`,
  skill: card,
  line: {
    name: card.name,
    english: card.english,
    icon: card.icon,
    why: t("build_checker.gems.cut.missing_tag"),
    flags: [],
  },
  gem: card,
  score: Number.POSITIVE_INFINITY,
});

const queue = computed(() =>
  todo.value
    .flatMap((card) => (card.missing ? [missingRow(card)] : stepRows(card)))
    .sort((a, b) => b.score - a.score),
);

interface Chip {
  key: string;
  kind: "priority" | "todo" | "missing" | "outside";
  name: string;
  english?: string;
  icon?: string;
  /** Quantas trocas faltam, ou por que ela está aqui. */
  note: string;
  count: number;
  skillId: string;
  ref: string;
  card?: GemCard | OutsideCard;
}

const pendingText = (count: number) =>
  t("build_checker.gems.pending_count", count);
const chips = computed<Chip[]>(() => [
  ...(queue.value.length
    ? [
        {
          key: PRIORITY_KEY,
          kind: "priority" as const,
          name: t("build_checker.gems.cut.priority_tab"),
          note: pendingText(queue.value.length),
          count: queue.value.length,
          skillId: "",
          ref: "",
        },
      ]
    : []),
  ...todo.value.map((card) => ({
    key: card.key,
    kind: card.missing ? ("missing" as const) : ("todo" as const),
    name: card.name,
    english: card.english,
    icon: card.icon,
    note: card.missing
      ? t("build_checker.gems.cut.missing_tag")
      : pendingText(card.steps.length),
    count: card.missing ? 0 : card.steps.length,
    skillId: card.skillId,
    ref: card.ref,
    card,
  })),
  ...outsideCards.value.map((card) => ({
    key: `out-${card.key}`,
    kind: "outside" as const,
    name: card.name,
    english: card.english,
    icon: card.icon,
    note: t(
      card.fromItem
        ? "build_checker.gems.outside.from_item"
        : "build_checker.gems.outside.slot_alert",
    ),
    count: 0,
    skillId: card.skillId,
    ref: card.ref,
    card,
  })),
]);

const active = computed(
  () => chips.value.find((c) => c.key === props.selectedKey) ?? chips.value[0],
);

const rows = computed<Row[]>(() => {
  const chip = active.value;
  if (chip?.kind === "priority")
    return queue.value.length <= PRIORITY_ALL
      ? queue.value
      : queue.value.slice(0, PRIORITY_MAX);
  const card = todo.value.find((c) => c.key === chip?.key);
  if (!card) return [];
  return card.missing ? [missingRow(card)] : stepRows(card);
});

const focused = computed(
  () =>
    rows.value.find((row) => row.key === props.focusedStepKey) ?? rows.value[0],
);

/** A gema em foco; fora do guia, a própria habilidade. */
const tip = computed(() => {
  const gem: GemInfo | undefined = focused.value?.gem ?? active.value?.card;
  if (!gem || (!focused.value && !gem.description)) return undefined;
  return { ...gem, cuttable: !!focused.value && !focused.value.line.leaving };
});

watch(
  active,
  (chip) => {
    emit(
      "active-target",
      chip && chip.kind !== "priority"
        ? { skillId: chip.skillId, skillRef: chip.ref }
        : null,
    );
  },
  { immediate: true },
);

watch(
  chips,
  (list) => {
    if (list.length && !list.some((c) => c.key === props.selectedKey)) {
      emit("select-skill", list[0].key);
    }
  },
  { immediate: true },
);

const otherOutside = computed(() =>
  outsideCards.value.find((card) => `out-${card.key}` !== active.value?.key),
);

const pobMessage = computed(() => {
  const { loading, error, items } = props.pobState;
  if (loading) return t("build_checker.gems.cut.loading_pob");
  if (error) return t("build_checker.gems.cut.no_pob");
  return items.length ? "" : t("build_checker.gems.cut.no_better");
});

const plainNotes = computed(() =>
  props.plan?.descriptionText
    ? markupToPlainText(props.plan.descriptionText).trim()
    : "",
);
const nextStage = computed(() =>
  nextGemStageLevel(props.plan, props.character.level),
);
</script>

<style scoped>
.ext-gemc {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-gemc :is(h4, p, ol, ul) {
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-gemc__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-1);
}
.ext-gemc__chip {
  gap: var(--ext-space-1);
  min-height: var(--ext-control);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-gemc__chip img {
  width: 1.25rem;
  height: 1.25rem;
}
.ext-gemc__chip small {
  font-variant-numeric: tabular-nums;
}
.ext-gemc__card,
.ext-gemc__box,
.ext-gemc__tip {
  padding: var(--ext-space-2);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-gemc__card {
  display: grid;
  justify-items: start;
  gap: var(--ext-space-1);
}
.ext-gemc__card header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--ext-space-2);
  justify-self: stretch;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-gemc__card h4 {
  color: var(--ext-gold);
  font: normal var(--ext-text-lg) var(--ext-font-display);
}
.ext-gemc__note {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-gemc__rows {
  justify-self: stretch;
}
.ext-gemc__rows li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  margin-inline: calc(-1 * var(--ext-space-1));
  padding: var(--ext-space-1);
  border-radius: var(--ext-radius);
}
.ext-gemc__rows li:hover {
  background: var(--ext-hover);
}
.ext-gemc__rows li[data-selected] {
  background: var(--ext-selected);
}
.ext-gemc__rows li[data-waiting] > :not(.ext-swap) {
  opacity: var(--ext-dim);
}
.ext-gemc__skill {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
}
.ext-gemc__skill img {
  width: 1rem;
  height: 1rem;
  object-fit: contain;
}
.ext-gemc__tip {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: start;
  gap: var(--ext-space-2);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  line-height: 1.4;
}
.ext-gemc__tip > img {
  width: 1.75rem;
  height: 1.75rem;
  object-fit: contain;
}
.ext-gemc__tip strong {
  color: var(--ext-ink);
}
.ext-gemc__other {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  font-size: var(--ext-text-sm);
}
.ext-gemc__other img {
  width: 1.25rem;
  height: 1.25rem;
  object-fit: contain;
}
.ext-gemc__other span {
  flex: 1;
  min-width: 0;
}
.ext-gemc__other small {
  color: var(--ext-muted);
}
.ext-gemc .ext-gemc__notes {
  max-height: 7.5rem;
  padding: var(--ext-space-2);
  overflow: auto;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  white-space: pre-line;
}
.ext-gemc__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-gemc__foot > span {
  margin-inline-start: auto;
}
.ext-gemc__empty {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  color: var(--ext-muted);
}
.ext-gemc__empty .ext-icon {
  color: var(--ext-verdict-run);
}
</style>
