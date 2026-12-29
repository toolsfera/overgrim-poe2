<template>
  <div class="ext-gemc">
    <!-- Faixa de atributos e skills atrasadas -->
    <div v-if="showStatus" class="ext-gemc__status">
      <div class="ext-gemc__attrs">
        <span
          v-for="attr in attrRows"
          :key="attr.id"
          :class="attr.full ? 'ext-gemc__attr-warn' : 'ext-gemc__attr'"
        >
          {{ attr.label }} {{ attr.value }}
        </span>
      </div>
      <span v-if="lowGems.length" class="ext-gemc__low">
        <ExtIcon name="warning" />
        {{
          t("build_checker.gems.low_badge", lowGems.length, {
            named: { level: lowExpected },
          })
        }}
      </span>
    </div>

    <!-- Chips de habilidades com o ícone real da gema (+ aba Prioridades) -->
    <div v-if="chips.length" class="ext-gemc__chips">
      <button
        v-for="chip in chips"
        :key="chip.key"
        type="button"
        class="ext-chip ext-gemc__chip"
        :data-kind="chip.kind"
        :aria-pressed="activeSkillKey === chip.key"
        :data-hud-act="`skill:${chip.key}`"
        :title="chip.english"
        @click="emit('select-skill', chip.key)"
      >
        <ExtIcon v-if="chip.kind === 'priority'" name="star" />
        <img
          v-else-if="chip.icon"
          :src="chip.icon"
          alt=""
          class="ext-gemc__chip-ico"
          draggable="false"
        />
        <span>{{ chip.name }}</span>
        <small v-if="chip.count > 0" class="ext-gemc__cnt">
          ({{ chip.count }})
        </small>
        <small v-else-if="chip.kind === 'missing'" class="ext-gemc__cnt">
          {{ t("build_checker.gems.missing_badge") }}
        </small>
        <ExtIcon
          v-else-if="chip.kind === 'outside'"
          :name="chip.fromItem ? 'info' : 'warning'"
        />
      </button>
    </div>

    <!-- Cartão focado (Prioridades ou habilidade selecionada, sem linhas divisórias) -->
    <section v-if="activeItem" class="ext-gemc__card">
      <header class="ext-gemc__card-head">
        <span class="ext-gemc__head-skill">
          <ExtIcon v-if="activeItem.kind === 'priority'" name="star" />
          <img
            v-else-if="activeItem.icon"
            :src="activeItem.icon"
            alt=""
            class="ext-gemc__skill-ico"
            draggable="false"
          />
          <strong>{{
            activeItem.kind === "priority"
              ? t("build_checker.gems.cut.priority_title")
              : activeItem.name
          }}</strong>
        </span>
        <span v-if="activeItem.kind === 'priority'">
          {{ t("build_checker.gems.pending_count", prioritySteps.length) }}
        </span>
        <span v-else-if="activeItem.kind === 'todo'">
          {{
            t("build_checker.gems.pending_count", activeItem.card.steps.length)
          }}
        </span>
        <span v-else-if="activeItem.kind === 'missing'">
          {{ t("build_checker.gems.cut.missing_tag") }}
        </span>
        <span v-else>
          {{ t("build_checker.gems.outside.heading") }}
        </span>
      </header>

      <!-- Fila de prioridades (primeiras trocas a fazer em todas as skills) -->
      <div v-if="activeItem.kind === 'priority'" class="ext-gemc__rows">
        <div
          v-for="(entry, idx) in priorityShown"
          :key="entry.key"
          class="ext-gemc__row"
          :data-selected="focusedKey === entry.key || undefined"
          :data-waiting="(entry.mark && isSwapPending(entry.mark)) || undefined"
        >
          <button
            type="button"
            class="ext-gemc__row-hit"
            :data-hud-act="`focus:${entry.key}`"
            @click="emit('focus-step', entry.key)"
          >
            <span class="ext-gemc__row-top">
              <span class="ext-gemc__prio-skill">
                <b class="ext-gemc__rank">#{{ idx + 1 }}</b>
                <img
                  v-if="entry.skillIcon"
                  :src="entry.skillIcon"
                  alt=""
                  class="ext-gemc__skill-ico-sm"
                  draggable="false"
                />
                <span class="ext-gemc__skill-label">{{ entry.skillName }}</span>
                <span class="ext-gemc__verb">{{ entry.action }}</span>
              </span>
              <span
                v-if="entry.gain && hasDelta(entry.gain)"
                class="ext-gemc__gain"
                :data-way="gainWay(entry.gain)"
              >
                {{ gainInline(entry.gain) }}
              </span>
              <span
                v-else-if="entry.role"
                class="ext-gemc__role"
                :data-useless="entry.useless || undefined"
              >
                {{ t(`build_checker.gems.role.${entry.role}`) }}
              </span>
              <span v-else class="ext-gemc__role">
                {{ t("build_checker.gems.cut.missing_tag") }}
              </span>
            </span>

            <span class="ext-gemc__row-line">
              <span v-if="entry.take" class="ext-gemc__gem-out">
                <img
                  v-if="entry.take.icon"
                  :src="entry.take.icon"
                  alt=""
                  class="ext-gemc__ico ext-gemc__ico--out"
                  draggable="false"
                />
                <span>{{ entry.take.name }}</span>
              </span>
              <ExtIcon
                v-if="entry.take && entry.put"
                name="arrow-right"
                class="ext-gemc__arrow"
              />
              <span
                v-if="entry.put"
                class="ext-gemc__gem-in"
                :title="entry.put.english"
              >
                <img
                  v-if="entry.put.icon"
                  :src="entry.put.icon"
                  alt=""
                  class="ext-gemc__ico"
                  draggable="false"
                />
                <strong>{{ entry.put.name }}</strong>
              </span>
            </span>
          </button>

          <div class="ext-gemc__row-foot">
            <span class="ext-gemc__meta">
              <span
                v-if="entry.incompatibleGuide"
                class="ext-gemc__attr-flag"
                :data-tooltip-title="
                  t('build_checker.gems.guide_incompatible_badge')
                "
                :title="
                  t(
                    entry.incompatibleGuide === 'undamageable_minions'
                      ? 'build_checker.gems.guide_incompatible_undamageable'
                      : 'build_checker.gems.guide_incompatible_generic',
                  )
                "
              >
                <ExtIcon name="warning" />
                {{ t("build_checker.gems.guide_incompatible_badge") }}
              </span>
              <span v-if="entry.attrAlert" class="ext-gemc__attr-flag">
                <ExtIcon name="warning" />
                {{
                  t("build_checker.gems.attr_full", {
                    attr: t(`build_checker.gems.attr_short.${entry.attrAlert}`),
                  })
                }}
              </span>
              <span v-if="entry.put?.tier">Nv {{ entry.put.tier }}</span>
              <template v-if="entry.put?.groups">
                <span>·</span>
                <span>{{ entry.put.groups }}</span>
              </template>
            </span>
            <span class="ext-gemc__acts">
              <ExtButton
                v-if="entry.put"
                small
                variant="ghost"
                class="ext-gemc__copy"
                :icon="copied === entry.put.cutName ? 'check' : 'copy'"
                :label="
                  t(
                    copied === entry.put.cutName
                      ? 'build_checker.gems.copied'
                      : 'build_checker.gems.copy',
                  )
                "
                :hint="entry.put.english"
                :data-hud-act="`copy:${entry.put.cutName}`"
                :data-copied="copied === entry.put.cutName || undefined"
                @click="copyGemName(entry.put.cutName)"
              />
              <SwapTick v-if="entry.mark" :mark="entry.mark" />
            </span>
          </div>
        </div>
      </div>

      <!-- Habilidade fora do guia -->
      <div
        v-else-if="activeItem.kind === 'outside'"
        class="ext-gemc__subcard"
        :data-tone="activeItem.card.fromItem ? 'item' : 'warn'"
      >
        <p class="ext-gemc__notice">
          <ExtIcon :name="activeItem.card.fromItem ? 'info' : 'warning'" />
          {{
            t(
              activeItem.card.fromItem
                ? "build_checker.gems.outside.from_item"
                : "build_checker.gems.outside.slot_alert",
            )
          }}
        </p>
        <ExtButton
          small
          variant="ghost"
          :label="t('build_checker.gems.outside.accept')"
          :data-hud-act="`accept:${activeItem.card.skillId}`"
          @click="acceptOutsideSkill(activeItem.card.skillId)"
        />
      </div>

      <!-- Habilidade faltando -->
      <div v-else-if="activeItem.kind === 'missing'" class="ext-gemc__subcard">
        <p class="ext-gemc__notice">
          {{ t("build_checker.gems.get_skill") }}
          {{ activeItem.card.becomes }}
        </p>
        <div class="ext-gemc__row-foot">
          <span class="ext-gemc__meta">
            <span v-if="activeItem.card.tier"
              >Nv {{ activeItem.card.tier }}</span
            >
            <template v-if="activeItem.card.groups">
              <span>·</span>
              <span>{{ activeItem.card.groups }}</span>
            </template>
          </span>
          <ExtButton
            small
            variant="ghost"
            :icon="copied === activeItem.card.cutName ? 'check' : 'copy'"
            :label="
              t(
                copied === activeItem.card.cutName
                  ? 'build_checker.gems.copied'
                  : 'build_checker.gems.copy',
              )
            "
            :data-hud-act="`copy:${activeItem.card.cutName}`"
            :data-copied="copied === activeItem.card.cutName || undefined"
            @click="copyGemName(activeItem.card.cutName)"
          />
        </div>
      </div>

      <!-- Passos pendentes da habilidade -->
      <div v-else class="ext-gemc__rows">
        <div
          v-for="step in activeItem.card.steps"
          :key="stepKey(step)"
          class="ext-gemc__row"
          :data-selected="focusedKey === stepKey(step) || undefined"
          :data-waiting="(step.mark && isSwapPending(step.mark)) || undefined"
        >
          <button
            type="button"
            class="ext-gemc__row-hit"
            :data-hud-act="`focus:${stepKey(step)}`"
            @click="emit('focus-step', stepKey(step))"
          >
            <span class="ext-gemc__row-top">
              <span class="ext-gemc__verb">{{ step.action }}</span>
              <span
                v-if="step.gain && hasDelta(step.gain)"
                class="ext-gemc__gain"
                :data-way="gainWay(step.gain)"
              >
                {{ gainInline(step.gain) }}
              </span>
              <span
                v-else
                class="ext-gemc__role"
                :data-useless="step.useless || undefined"
              >
                {{ t(`build_checker.gems.role.${step.role}`) }}
              </span>
            </span>

            <span class="ext-gemc__row-line">
              <span v-if="step.take" class="ext-gemc__gem-out">
                <img
                  v-if="step.take.icon"
                  :src="step.take.icon"
                  alt=""
                  class="ext-gemc__ico ext-gemc__ico--out"
                  draggable="false"
                />
                <span>{{ step.take.name }}</span>
              </span>
              <ExtIcon
                v-if="step.take && step.put"
                name="arrow-right"
                class="ext-gemc__arrow"
              />
              <span
                v-if="step.put"
                class="ext-gemc__gem-in"
                :title="step.put.english"
              >
                <img
                  v-if="step.put.icon"
                  :src="step.put.icon"
                  alt=""
                  class="ext-gemc__ico"
                  draggable="false"
                />
                <strong>{{ step.put.name }}</strong>
              </span>
            </span>
          </button>

          <div class="ext-gemc__row-foot">
            <span class="ext-gemc__meta">
              <span
                v-if="step.incompatibleGuide"
                class="ext-gemc__attr-flag"
                :data-tooltip-title="
                  t('build_checker.gems.guide_incompatible_badge')
                "
                :title="
                  t(
                    step.incompatibleGuide === 'undamageable_minions'
                      ? 'build_checker.gems.guide_incompatible_undamageable'
                      : 'build_checker.gems.guide_incompatible_generic',
                  )
                "
              >
                <ExtIcon name="warning" />
                {{ t("build_checker.gems.guide_incompatible_badge") }}
              </span>
              <span v-if="step.attrAlert" class="ext-gemc__attr-flag">
                <ExtIcon name="warning" />
                {{
                  t("build_checker.gems.attr_full", {
                    attr: t(`build_checker.gems.attr_short.${step.attrAlert}`),
                  })
                }}
              </span>
              <span v-if="step.put?.tier">Nv {{ step.put.tier }}</span>
              <template v-if="step.put?.groups">
                <span>·</span>
                <span>{{ step.put.groups }}</span>
              </template>
            </span>
            <span class="ext-gemc__acts">
              <ExtButton
                v-if="step.put"
                small
                variant="ghost"
                class="ext-gemc__copy"
                :icon="copied === step.put.cutName ? 'check' : 'copy'"
                :label="
                  t(
                    copied === step.put.cutName
                      ? 'build_checker.gems.copied'
                      : 'build_checker.gems.copy',
                  )
                "
                :hint="step.put.english"
                :data-hud-act="`copy:${step.put.cutName}`"
                :data-copied="copied === step.put.cutName || undefined"
                @click="copyGemName(step.put.cutName)"
              />
              <SwapTick v-if="step.mark" :mark="step.mark" />
            </span>
          </div>
        </div>
      </div>
    </section>

    <p v-else class="ext-gemc__empty">
      <ExtIcon name="check" />
      {{ t("build_checker.gems.pinned_done") }}
    </p>

    <!-- Dica curta da gema em foco -->
    <div v-if="tipInfo" class="ext-gemc__tip">
      <img
        v-if="tipInfo.icon"
        :src="tipInfo.icon"
        alt=""
        class="ext-gemc__tip-ico"
        draggable="false"
      />
      <div class="ext-gemc__tip-body">
        <strong :title="tipInfo.english">{{ tipInfo.name }}</strong>
        <p v-if="tipInfo.description">{{ tipInfo.description }}</p>
        <small v-if="tipInfo.cutLine">{{ tipInfo.cutLine }}</small>
      </div>
    </div>

    <!-- Melhores suportes pelo PoB (sob demanda, por habilidade) -->
    <ExtButton
      v-if="
        activeItem &&
        activeItem.kind !== 'missing' &&
        activeItem.kind !== 'priority'
      "
      small
      variant="ghost"
      icon="tip"
      class="ext-gemc__pob-btn"
      :label="
        t(
          pobOpen
            ? 'build_checker.gems.cut.hide_supports'
            : 'build_checker.gems.cut.best_supports',
        )
      "
      data-hud-act="pob-supports"
      @click="emit('toggle-pob', activeItem.skillId, activeItem.ref)"
    />

    <div v-if="pobOpen && activeItem" class="ext-gemc__pob-list">
      <p v-if="pobState.loading" class="ext-gemc__pob-note">
        {{ t("build_checker.gems.cut.loading_pob") }}
      </p>
      <p v-else-if="pobState.error" class="ext-gemc__pob-note">
        {{ t("build_checker.gems.cut.no_pob") }}
      </p>
      <p v-else-if="!pobState.items.length" class="ext-gemc__pob-note">
        {{ t("build_checker.gems.cut.no_better") }}
      </p>
      <ul v-else>
        <li v-for="item in pobState.items" :key="item.name">
          <img
            v-if="item.icon"
            :src="item.icon"
            alt=""
            class="ext-gemc__ico"
            draggable="false"
          />
          <span class="ext-gemc__pob-name" :title="item.english">
            {{ item.label }}
          </span>
          <span class="ext-gemc__pob-gain">+{{ formatGain(item.gain) }}%</span>
          <span v-if="item.tier" class="ext-gemc__pob-tier">
            Nv {{ item.tier }}
          </span>
          <ExtButton
            small
            icon-only
            variant="ghost"
            class="ext-gemc__copy"
            :icon="copied === item.label ? 'check' : 'copy'"
            :label="t('build_checker.gems.copy')"
            :data-hud-act="`copy:${item.label}`"
            :data-copied="copied === item.label || undefined"
            @click="copyGemName(item.label)"
          />
        </li>
      </ul>
    </div>

    <!-- Lembrete discreto de outra skill fora do guia -->
    <div
      v-if="otherOutside"
      class="ext-gemc__foot-extra"
      :data-item="otherOutside.fromItem || undefined"
    >
      <span class="ext-gemc__foot-extra-name">
        <img
          v-if="otherOutside.icon"
          :src="otherOutside.icon"
          alt=""
          class="ext-gemc__ico"
          draggable="false"
        />
        <span>{{ otherOutside.name }}</span>
        <small>
          {{
            otherOutside.fromItem
              ? "(item)"
              : t("build_checker.gems.outside.heading")
          }}
        </small>
      </span>
      <ExtButton
        small
        variant="ghost"
        :label="t('build_checker.gems.outside.accept')"
        :data-hud-act="`accept:${otherOutside.skillId}`"
        @click="acceptOutsideSkill(otherOutside.skillId)"
      />
    </div>

    <!-- Notas da build recolhíveis -->
    <div v-if="notesOpen && plainNotes" class="ext-gemc__notes">
      {{ plainNotes }}
    </div>

    <footer class="ext-gemc__foot">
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
        v-else-if="acceptedCount > 0"
        small
        variant="ghost"
        :label="t('build_checker.gems.outside.restore', acceptedCount)"
        data-hud-act="restore-outside"
        @click="restoreAllOutside()"
      />
      <span v-if="nextStage" class="ext-gemc__next">
        {{ t("build_checker.gems.cut.next_stage", [nextStage]) }}
      </span>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from "vue";
import {
  ATTRS,
  nextGemStageLevel,
  type SupportCapacity,
} from "../../core/build-checker/gem-overlay";
import { changes } from "../../core/build-checker/impact";
import { markupToPlainText } from "../../core/build-plan/markup";
import type { BuildPlan, PlannedGem } from "../../core/build-plan/types";
import type { Finding } from "../../core/build-checker/fundamentals";
import type { CharacterSnapshot } from "../../core/build-checker/types";
import type { Gem } from "../../core/reference/gems";
import { ExtButton, ExtIcon } from "../components";
import { useExtI18n } from "../i18n";
import SwapTick from "./SwapTick.vue";
import {
  acceptedOutsideCount,
  acceptOutsideSkill,
  isOutsideAccepted,
  restoreAllOutside,
} from "./accepted-outside-store";
import { copiedGem, copyGemName } from "./copy-gem";
import { isSwapPending } from "./gem-swaps-store";
import { useGainText } from "./impact-text";
import type { SwapGain as GainValue } from "./use-swap-gains";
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
const gainText = useGainText();
const { todo, outsideCards, capacity, lowGems, lowExpected } =
  useGemPlan(props);

const copied = copiedGem;
const acceptedCount = acceptedOutsideCount;

const visibleOutside = computed(() =>
  outsideCards.value.filter(
    (card) => card.skillId && !isOutsideAccepted(card.skillId),
  ),
);

const PRIORITY_KEY = "__priority__";
const PRIORITY_MAX = 6;
const ACTION_WEIGHT: Record<string, number> = {
  add: 3,
  swap: 2,
  upgrade: 1,
  remove: 0,
};

interface TipGem {
  name: string;
  english?: string;
  icon?: string;
  description?: string;
  groups?: string;
  tier?: number;
  cutName: string;
}

interface PriorityEntry {
  key: string;
  skillName: string;
  skillIcon?: string;
  action: string;
  take?: TipGem;
  put?: TipGem;
  gain?: GainValue;
  role?: string;
  useless?: boolean;
  incompatibleGuide?: "undamageable_minions" | "incompatible";
  attrAlert?: "str" | "dex" | "int" | null;
  mark?: { skill: string; put?: string; take?: string };
  score: number;
}

const prioritySteps = computed<PriorityEntry[]>(() => {
  const out: PriorityEntry[] = [];
  for (const card of todo.value) {
    if (card.missing) {
      out.push({
        key: `miss-${card.key}`,
        skillName: card.name,
        skillIcon: card.icon,
        action: t("build_checker.gems.action.add"),
        put: {
          name: card.name,
          english: card.english,
          icon: card.icon,
          description: card.description,
          groups: card.groups,
          tier: card.tier,
          cutName: card.cutName,
        },
        score: Number.POSITIVE_INFINITY,
      });
      continue;
    }
    for (const step of card.steps) {
      const worth = step.gain ? step.gain.share + step.gain.life : 0;
      const weight = ACTION_WEIGHT[step.kind] ?? 0;
      out.push({
        key: `${card.key}:${step.take?.ref ?? ""}>${step.put?.ref ?? ""}`,
        skillName: card.name,
        skillIcon: card.icon,
        action: step.action,
        take: step.take,
        put: step.put,
        gain: step.gain,
        role: step.role,
        useless: step.useless,
        incompatibleGuide: step.incompatibleGuide,
        attrAlert: step.attrAlert,
        mark: step.mark,
        score:
          (step.incompatibleGuide ? -1000 : 0) +
          (step.useless ? 1000 : 0) +
          worth +
          weight * 0.01,
      });
    }
  }
  return out.sort((a, b) => b.score - a.score);
});

const priorityShown = computed(() =>
  prioritySteps.value.length <= 8
    ? prioritySteps.value
    : prioritySteps.value.slice(0, PRIORITY_MAX),
);

type ChipItem =
  | {
      key: typeof PRIORITY_KEY;
      kind: "priority";
      name: string;
      english?: string;
      icon?: string;
      count: number;
      fromItem: false;
      skillId: "";
      ref: "";
    }
  | {
      key: string;
      kind: "todo" | "missing";
      name: string;
      english?: string;
      icon?: string;
      count: number;
      fromItem: false;
      skillId: string;
      ref: string;
      card: (typeof todo.value)[number];
    }
  | {
      key: string;
      kind: "outside";
      name: string;
      english?: string;
      icon?: string;
      count: number;
      fromItem: boolean;
      skillId: string;
      ref: string;
      card: (typeof visibleOutside.value)[number];
    };

const chips = computed<ChipItem[]>(() => [
  ...(prioritySteps.value.length > 0
    ? [
        {
          key: PRIORITY_KEY as typeof PRIORITY_KEY,
          kind: "priority" as const,
          name: t("build_checker.gems.cut.priority_tab"),
          count: prioritySteps.value.length,
          fromItem: false as const,
          skillId: "" as const,
          ref: "" as const,
        },
      ]
    : []),
  ...todo.value.map((card) => ({
    key: card.key,
    kind: (card.missing ? "missing" : "todo") as "todo" | "missing",
    name: card.name,
    english: card.english,
    icon: card.icon,
    count: card.missing ? 0 : card.steps.length,
    fromItem: false as const,
    skillId: card.skillId,
    ref: card.ref,
    card,
  })),
  ...visibleOutside.value.map((card) => ({
    key: `out-${card.key}`,
    kind: "outside" as const,
    name: card.name,
    english: card.english,
    icon: card.icon,
    count: 0,
    fromItem: card.fromItem,
    skillId: card.skillId,
    ref: card.ref,
    card,
  })),
]);

const activeItem = computed(
  () => chips.value.find((c) => c.key === props.selectedKey) ?? chips.value[0],
);
const activeSkillKey = computed(() => activeItem.value?.key ?? "");

watch(
  activeItem,
  (item) => {
    emit(
      "active-target",
      item && item.kind !== "priority"
        ? { skillId: item.skillId, skillRef: item.ref }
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

const stepKey = (step: { take?: { ref: string }; put?: { ref: string } }) =>
  `${step.take?.ref ?? ""}>${step.put?.ref ?? ""}`;

const focusedKey = computed(() => {
  const item = activeItem.value;
  if (!item) return "";
  if (item.kind === "priority") {
    return priorityShown.value.some((s) => s.key === props.focusedStepKey)
      ? props.focusedStepKey
      : (priorityShown.value[0]?.key ?? "");
  }
  if (item.kind !== "todo" || !item.card.steps.length) return "";
  return item.card.steps.some((s) => stepKey(s) === props.focusedStepKey)
    ? props.focusedStepKey
    : stepKey(item.card.steps[0]);
});

const tipInfo = computed(() => {
  const item = activeItem.value;
  if (!item) return null;
  if (item.kind === "priority") {
    const entry = priorityShown.value.find((s) => s.key === focusedKey.value);
    const gem = entry?.put ?? entry?.take;
    if (!gem) return null;
    const cutLine =
      gem.groups && gem.tier
        ? t("build_checker.gems.cut.cut_in", {
            groups: gem.groups,
            level: t("build_checker.gems.cut_level", [gem.tier]),
          })
        : "";
    return {
      name: gem.name,
      english: gem.english,
      icon: gem.icon,
      description: gem.description,
      cutLine,
    };
  }
  if (item.kind === "todo") {
    const step = item.card.steps.find((s) => stepKey(s) === focusedKey.value);
    const gem = step?.put ?? step?.take;
    if (!gem) return null;
    const cutLine =
      gem.groups && gem.tier
        ? t("build_checker.gems.cut.cut_in", {
            groups: gem.groups,
            level: t("build_checker.gems.cut_level", [gem.tier]),
          })
        : "";
    return {
      name: gem.name,
      english: gem.english,
      icon: gem.icon,
      description: gem.description,
      cutLine,
    };
  }
  if (item.kind === "missing") {
    const cutLine =
      item.card.groups && item.card.tier
        ? t("build_checker.gems.cut.cut_in", {
            groups: item.card.groups,
            level: t("build_checker.gems.cut_level", [item.card.tier]),
          })
        : "";
    return {
      name: item.card.name,
      english: item.card.english,
      icon: item.card.icon,
      description: item.card.description,
      cutLine,
    };
  }
  return item.card.description
    ? {
        name: item.card.name,
        english: item.card.english,
        icon: item.card.icon,
        description: item.card.description,
        cutLine: "",
      }
    : null;
});

const otherOutside = computed(() =>
  visibleOutside.value.find(
    (card) => `out-${card.key}` !== activeSkillKey.value,
  ),
);

const attrRows = computed(() =>
  ATTRS.map((id) => {
    const cap: SupportCapacity[typeof id] = capacity.value[id];
    const hasMax = cap.max !== undefined;
    return {
      id,
      label: t(`build_checker.gems.attr_short.${id}`),
      value: hasMax ? `${cap.used}/${cap.max}` : `${cap.used}`,
      full: hasMax && cap.used >= (cap.max ?? 0),
    };
  }),
);
const showStatus = computed(
  () =>
    lowGems.value.length > 0 ||
    ATTRS.some(
      (id) =>
        capacity.value[id].used > 0 || capacity.value[id].max !== undefined,
    ),
);

const plainNotes = computed(() =>
  props.plan?.descriptionText
    ? markupToPlainText(props.plan.descriptionText).trim()
    : "",
);
const nextStage = computed(() =>
  nextGemStageLevel(props.plan, props.character.level),
);

const hasDelta = (gain: GainValue) =>
  changes(gain.damage) || changes(gain.life);

const isLifeGain = (gain: GainValue) =>
  !changes(gain.damage) && changes(gain.life);

const gainWay = (gain: GainValue) => {
  const val = isLifeGain(gain) ? gain.life : gain.damage;
  if (!changes(val)) return "same";
  return val > 0 ? "up" : "down";
};

const gainInline = (gain: GainValue) => {
  const life = isLifeGain(gain);
  const val = life ? gain.life : gain.damage;
  return `${gainText(val)} ${t(`build_checker.gems.gain.${life ? "life" : "damage"}`)}`;
};

const formatGain = (gain: number) =>
  Number.isInteger(gain) ? String(gain) : gain.toFixed(1).replace(".", ",");
</script>

<style scoped>
.ext-gemc {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-gemc__status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 0 2px;
  background: transparent;
  font-size: var(--ext-text-xs);
  font-variant-numeric: tabular-nums;
}
.ext-gemc__attrs {
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}
.ext-gemc__attr {
  color: var(--ext-muted);
}
.ext-gemc__attr-warn {
  padding: 2px 6px;
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, var(--ext-verdict-skip) 18%, transparent);
  color: var(--ext-verdict-skip);
  font-weight: 600;
}
.ext-gemc__low {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, var(--ext-verdict-caution) 14%, transparent);
  color: var(--ext-verdict-caution);
  white-space: nowrap;
}
.ext-gemc__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.ext-gemc__chip {
  height: auto;
  min-height: var(--ext-control-sm);
  padding: 3px 8px 3px 5px;
  font-size: var(--ext-text-xs);
}
.ext-gemc__chip-ico {
  flex: none;
  width: 1.15rem;
  height: 1.15rem;
  object-fit: contain;
}
.ext-gemc__cnt {
  color: var(--ext-gold);
  opacity: 0.9;
  font-variant-numeric: tabular-nums;
}
.ext-gemc__card {
  display: grid;
  gap: 6px;
  padding: var(--ext-pad-row);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-gemc__card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-inline: 2px;
}
.ext-gemc__head-skill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}
.ext-gemc__skill-ico {
  flex: none;
  width: 1.4rem;
  height: 1.4rem;
  object-fit: contain;
}
.ext-gemc__card-head strong {
  color: var(--ext-gold);
  font-size: var(--ext-text-md);
}
.ext-gemc__card-head > span:last-child {
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
  white-space: nowrap;
}
.ext-gemc__rows {
  display: grid;
  gap: 6px;
}
.ext-gemc__row {
  display: grid;
  gap: 5px;
  min-width: 0;
  overflow: hidden;
  padding: 5px 6px;
  border-radius: var(--ext-radius);
  background: transparent;
}
.ext-gemc__row[data-selected] {
  background: color-mix(in srgb, var(--ext-gold) 9%, transparent);
}
.ext-gemc__row[data-waiting] > :not(.ext-gemc__row-foot) {
  opacity: var(--ext-dim);
}
.ext-gemc__row-hit {
  display: grid;
  gap: 4px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.ext-gemc__row-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.ext-gemc__prio-skill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.ext-gemc__rank {
  color: var(--ext-gold);
  font: normal var(--ext-text-xs) var(--ext-font-display);
  font-variant-numeric: tabular-nums;
}
.ext-gemc__skill-ico-sm {
  flex: none;
  width: 1.05rem;
  height: 1.05rem;
  object-fit: contain;
}
.ext-gemc__skill-label {
  color: var(--ext-ink);
  font-size: var(--ext-text-xs);
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ext-gemc__verb {
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.ext-gemc__gain {
  font-size: var(--ext-text-xs);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ext-gemc__gain[data-way="up"] {
  color: var(--ext-verdict-run);
}
.ext-gemc__gain[data-way="down"] {
  color: var(--ext-verdict-skip);
}
.ext-gemc__role {
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
  white-space: nowrap;
}
.ext-gemc__role[data-useless] {
  color: var(--ext-verdict-skip);
  font-weight: 600;
}
.ext-gemc__row-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow: hidden;
  font-size: var(--ext-text-sm);
  line-height: 1.2;
}
.ext-gemc__gem-out,
.ext-gemc__gem-in {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.ext-gemc__gem-out {
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}
.ext-gemc__ico {
  flex: none;
  width: 1.25rem;
  height: 1.25rem;
  object-fit: contain;
}
.ext-gemc__ico--out {
  opacity: 0.55;
}
.ext-gemc__arrow {
  color: var(--ext-gold);
  font-size: 0.72rem;
}
.ext-gemc__row-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: var(--ext-text-xs);
  color: var(--ext-muted);
}
.ext-gemc__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}
.ext-gemc__attr-flag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: var(--ext-verdict-skip);
  font-weight: 600;
  white-space: nowrap;
}
.ext-gemc__acts {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 4px;
}
.ext-gemc__copy[data-copied] {
  color: var(--ext-verdict-run);
}
.ext-gemc__subcard {
  display: grid;
  gap: 7px;
  padding: 2px;
  border-radius: var(--ext-radius);
  background: transparent;
  font-size: var(--ext-text-xs);
}
.ext-gemc__subcard[data-tone="warn"] {
  padding: 6px 8px;
  background: color-mix(in srgb, var(--ext-verdict-skip) 11%, transparent);
}
.ext-gemc__notice {
  display: flex;
  align-items: center;
  gap: 5px;
  margin: 0;
  color: var(--ext-ink);
}
.ext-gemc__tip {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 10px;
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
  line-height: 1.38;
}
.ext-gemc__tip-ico {
  flex: none;
  width: 1.65rem;
  height: 1.65rem;
  object-fit: contain;
}
.ext-gemc__tip-body {
  min-width: 0;
}
.ext-gemc__tip-body strong {
  color: var(--ext-ink);
}
.ext-gemc__tip-body p {
  margin: 2px 0 0;
}
.ext-gemc__tip-body small {
  display: block;
  margin-top: 3px;
  color: var(--ext-gold);
}
.ext-gemc__pob-btn {
  width: 100%;
  justify-content: center;
}
.ext-gemc__pob-list {
  padding: var(--ext-pad-row);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-gemc__pob-note {
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}
.ext-gemc__pob-list ul {
  display: grid;
  gap: 5px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-gemc__pob-list li {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  overflow: hidden;
  padding: 2px 0;
  background: transparent;
  font-size: var(--ext-text-xs);
}
.ext-gemc__pob-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ext-gemc__pob-gain {
  color: var(--ext-verdict-run);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.ext-gemc__pob-tier {
  color: var(--ext-muted);
  font-variant-numeric: tabular-nums;
}
.ext-gemc__foot-extra {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: var(--ext-pad-chip);
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, var(--ext-verdict-skip) 10%, var(--ext-well));
  font-size: var(--ext-text-xs);
  color: var(--ext-muted);
}
.ext-gemc__foot-extra[data-item] {
  background: var(--ext-well);
}
.ext-gemc__foot-extra-name {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.ext-gemc__notes {
  max-height: 7.5rem;
  overflow: auto;
  padding: 8px 10px;
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
  line-height: 1.4;
  white-space: pre-line;
}
.ext-gemc__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 2px;
  font-size: var(--ext-text-xs);
  color: var(--ext-muted);
}
.ext-gemc__next {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.ext-gemc__empty {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  margin: 0;
  padding: var(--ext-pad-chip);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-gemc__empty .ext-icon {
  color: var(--ext-verdict-run);
}
</style>
