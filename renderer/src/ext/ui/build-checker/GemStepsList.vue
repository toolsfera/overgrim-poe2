<template>
  <div class="ext-geml">
    <!-- Barra de capacidade de atributos e skills atrasadas de nível -->
    <div v-if="showStatus" class="ext-geml__status">
      <div class="ext-geml__attrs">
        <span
          v-for="attr in attrRows"
          :key="attr.id"
          :class="attr.full ? 'ext-geml__attr-warn' : 'ext-geml__attr'"
        >
          {{ attr.label }} {{ attr.value }}
        </span>
      </div>
      <span v-if="lowGems.length" class="ext-geml__low">
        <ExtIcon name="warning" />
        {{
          t("build_checker.gems.low_badge", lowGems.length, {
            named: { level: lowExpected },
          })
        }}
      </span>
    </div>

    <p v-if="!todo.length && !visibleOutside.length" class="ext-geml__done">
      <ExtIcon name="check" />
      {{ t("build_checker.gems.pinned_done") }}
    </p>

    <ol v-if="todo.length" class="ext-geml__list">
      <li v-for="(card, index) in todo" :key="card.key" class="ext-geml__card">
        <header :title="card.english">
          <b>{{ index + 1 }}</b>
          <img
            :src="card.icon"
            alt=""
            class="ext-geml__skill-ico"
            draggable="false"
          />
          <span class="ext-geml__skill-name">{{ card.name }}</span>
          <template v-if="card.missing">
            <span class="ext-geml__lvl" :title="card.cut?.hint">
              {{ shortLevel(card.tier) }}
            </span>
            <ExtButton
              small
              variant="ghost"
              :icon="copied === card.cutName ? 'check' : 'copy'"
              :label="
                t(
                  copied === card.cutName
                    ? 'build_checker.gems.copied'
                    : 'build_checker.gems.copy',
                )
              "
              :hint="card.cut?.hint || card.english"
              :data-hud-act="`copy:${card.cutName}`"
              :data-copied="copied === card.cutName || undefined"
              @click="copyGemName(card.cutName)"
            />
          </template>
        </header>

        <p v-if="card.missing" class="ext-geml__miss">
          {{ t("build_checker.gems.get_skill") }} {{ card.becomes }}
        </p>

        <ul v-if="card.steps.length" class="ext-geml__steps">
          <li
            v-for="step in card.steps"
            :key="`${step.take?.ref}>${step.put?.ref}`"
            class="ext-geml__step"
            :data-useless="step.useless || undefined"
            :data-waiting="(step.mark && isSwapPending(step.mark)) || undefined"
          >
            <span class="ext-geml__do">{{ step.action }}</span>

            <span class="ext-geml__pair">
              <span
                v-if="step.take"
                class="ext-geml__gem"
                data-out
                :title="gemTitle(step.take)"
              >
                <img
                  v-if="step.take.icon"
                  :src="step.take.icon"
                  alt=""
                  class="ext-geml__ico ext-geml__ico--out"
                  draggable="false"
                />
                <span>{{ step.take.name }}</span>
              </span>
              <ExtIcon
                v-if="step.take && step.put"
                name="arrow-right"
                class="ext-geml__arrow"
              />
              <span
                v-if="step.put"
                class="ext-geml__gem"
                :title="gemTitle(step.put)"
              >
                <img
                  v-if="step.put.icon"
                  :src="step.put.icon"
                  alt=""
                  class="ext-geml__ico"
                  draggable="false"
                />
                <span>{{ step.put.name }}</span>
              </span>
            </span>

            <span class="ext-geml__impact">
              <span
                v-if="step.gain && hasDelta(step.gain)"
                class="ext-geml__gain"
                :data-way="gainWay(step.gain)"
                :title="gainHint(step.gain)"
              >
                {{ gainInline(step.gain) }}
              </span>
              <span
                v-else
                class="ext-geml__role"
                :data-useless="step.useless || undefined"
                :title="step.reason || undefined"
              >
                {{ t(`build_checker.gems.role.${step.role}`) }}
              </span>
              <span
                v-if="step.incompatibleGuide"
                class="ext-geml__attr-flag"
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
              <span v-if="step.attrAlert" class="ext-geml__attr-flag">
                <ExtIcon name="warning" />
                {{
                  t("build_checker.gems.attr_full", {
                    attr: t(`build_checker.gems.attr_short.${step.attrAlert}`),
                  })
                }}
              </span>
            </span>

            <span
              v-if="step.put?.tier"
              class="ext-geml__lvl"
              :title="step.put.cut?.hint"
            >
              {{ shortLevel(step.put.tier) }}
            </span>

            <span class="ext-geml__acts">
              <ExtButton
                v-if="step.put"
                small
                icon-only
                variant="ghost"
                class="ext-geml__copy"
                :icon="copied === step.put.cutName ? 'check' : 'copy'"
                :label="
                  t(
                    copied === step.put.cutName
                      ? 'build_checker.gems.copied'
                      : 'build_checker.gems.copy',
                  )
                "
                :hint="step.put.cut?.hint || step.put.english"
                :data-hud-act="`copy:${step.put.cutName}`"
                :data-copied="copied === step.put.cutName || undefined"
                @click="copyGemName(step.put.cutName)"
              />
              <SwapTick v-if="step.mark" :mark="step.mark" />
            </span>
          </li>
        </ul>
      </li>
    </ol>

    <section v-if="visibleOutside.length" class="ext-geml__outside">
      <h4>{{ t("build_checker.gems.outside.heading") }}</h4>
      <div
        v-for="card in visibleOutside"
        :key="card.key"
        class="ext-geml__out-card"
        :data-item="card.fromItem || undefined"
      >
        <div class="ext-geml__out-info" :title="card.english">
          <img
            v-if="card.icon"
            :src="card.icon"
            alt=""
            class="ext-geml__ico"
            draggable="false"
          />
          <span>
            <strong>{{ card.name }}</strong>
            <small>{{
              t(
                card.fromItem
                  ? "build_checker.gems.outside.from_item"
                  : "build_checker.gems.outside.slot_alert",
              )
            }}</small>
          </span>
        </div>
        <ExtButton
          small
          variant="ghost"
          :label="t('build_checker.gems.outside.accept')"
          :data-hud-act="`accept:${card.skillId}`"
          @click="acceptOutsideSkill(card.skillId)"
        />
      </div>
    </section>

    <ExtButton
      v-if="acceptedCount > 0"
      small
      variant="ghost"
      class="ext-geml__restore"
      :label="t('build_checker.gems.outside.restore', acceptedCount)"
      data-hud-act="restore-outside"
      @click="restoreAllOutside()"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import {
  ATTRS,
  type SupportCapacity,
} from "../../core/build-checker/gem-overlay";
import { changes, isWeakGain } from "../../core/build-checker/impact";
import type { Finding } from "../../core/build-checker/fundamentals";
import type { CharacterSnapshot } from "../../core/build-checker/types";
import type { PlannedGem } from "../../core/build-plan/types";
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

/** Lista compacta de trocas de gemas para usar junto com a tela de Habilidades do jogo. */
const props = defineProps<{
  character: CharacterSnapshot;
  findings: Finding[];
  gems: Gem[];
  /** Gemas do guia na etapa do nível; sem guia, nada é comparado. */
  guideGems?: PlannedGem[];
}>();
const { t } = useExtI18n();
const gainText = useGainText();
const { todo, outsideCards, capacity, lowGems, lowExpected } =
  useGemPlan(props);

const copied = copiedGem;
const acceptedCount = acceptedOutsideCount;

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

const visibleOutside = computed(() =>
  outsideCards.value.filter(
    (card) => card.skillId && !isOutsideAccepted(card.skillId),
  ),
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
  const label = t(`build_checker.gems.gain.${life ? "life" : "damage"}`);
  return `${gainText(val)} ${label}`;
};

const gainHint = (gain: GainValue) => {
  const life = isLifeGain(gain);
  const way = gainWay(gain);
  return [
    t("item_impact.source"),
    !life ? t(`build_checker.gems.gain.${gain.own ? "own" : "main"}_hint`) : "",
    !life && isWeakGain(gain)
      ? t("build_checker.gems.gain.weak_hint", {
          share: gainText(gain.share),
        })
      : "",
    way === "down" ? t("build_checker.gems.gain.down_hint") : "",
  ]
    .filter(Boolean)
    .join("\n");
};

const shortLevel = (tier: number) => (tier > 0 ? `Nv ${tier}` : "");

const gemTitle = (gem: {
  english?: string;
  cut?: { hint?: string };
  groups?: string;
}) => [gem.english, gem.cut?.hint || gem.groups].filter(Boolean).join(" · ");
</script>

<style scoped>
.ext-geml {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-geml__status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
  padding: 0 2px;
  background: transparent;
  font-size: var(--ext-text-xs);
  font-variant-numeric: tabular-nums;
}
.ext-geml__attrs {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  white-space: nowrap;
}
.ext-geml__attr {
  color: var(--ext-muted);
}
.ext-geml__attr-warn {
  padding: 2px 6px;
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, var(--ext-verdict-skip) 18%, transparent);
  color: var(--ext-verdict-skip);
  font-weight: 600;
}
.ext-geml__low {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, var(--ext-verdict-caution) 14%, transparent);
  color: var(--ext-verdict-caution);
  white-space: nowrap;
}
.ext-geml__list,
.ext-geml__steps {
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-geml__list {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-geml__card {
  display: grid;
  gap: 6px;
  padding: var(--ext-pad-row);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-geml__card header {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  font-weight: 600;
  line-height: 1.2;
}
.ext-geml__card header b {
  min-width: 0.9rem;
  color: var(--ext-gold);
  font: normal var(--ext-text-md) var(--ext-font-display);
}
.ext-geml__skill-ico {
  flex: none;
  width: 1.45rem;
  height: 1.45rem;
  object-fit: contain;
}
.ext-geml__skill-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ext-geml__miss {
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}
.ext-geml__steps {
  display: grid;
  gap: 4px;
}
.ext-geml__step {
  display: flex;
  align-items: center;
  gap: 7px;
  min-height: 1.75rem;
  min-width: 0;
  padding: 3px 2px;
  border-radius: var(--ext-radius);
  background: transparent;
  font-size: var(--ext-text-sm);
  line-height: 1.15;
}
.ext-geml__step:hover {
  background: var(--ext-hover);
}
.ext-geml__step[data-waiting] > :not(.ext-geml__acts) {
  opacity: var(--ext-dim);
}
.ext-geml__do {
  flex: 0 0 3.7rem;
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}
.ext-geml__pair {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: 5px;
  min-width: 0;
  overflow: hidden;
}
.ext-geml__arrow {
  flex: none;
  color: var(--ext-gold);
  font-size: 0.72rem;
}
.ext-geml__gem {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  white-space: nowrap;
}
.ext-geml__gem span {
  overflow: hidden;
  text-overflow: ellipsis;
}
.ext-geml__gem[data-out] {
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}
.ext-geml__ico {
  flex: none;
  width: 1.25rem;
  height: 1.25rem;
  object-fit: contain;
}
.ext-geml__ico--out {
  opacity: 0.55;
}
.ext-geml__impact {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 6px;
  margin-left: auto;
  white-space: nowrap;
}
.ext-geml__gain {
  font-size: var(--ext-text-xs);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ext-geml__gain[data-way="up"] {
  color: var(--ext-verdict-run);
}
.ext-geml__gain[data-way="down"] {
  color: var(--ext-verdict-skip);
}
.ext-geml__role {
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
  white-space: nowrap;
}
.ext-geml__role[data-useless] {
  color: var(--ext-verdict-skip);
  font-weight: 600;
}
.ext-geml__attr-flag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 5px;
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, var(--ext-verdict-skip) 15%, transparent);
  color: var(--ext-verdict-skip);
  font-size: var(--ext-text-xs);
  font-weight: 600;
  white-space: nowrap;
}
.ext-geml__lvl {
  flex: none;
  min-width: 2.35rem;
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
  text-align: right;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ext-geml__acts {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 4px;
}
.ext-geml__copy[data-copied] {
  color: var(--ext-verdict-run);
}
.ext-geml__done {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  margin: 0;
  padding: var(--ext-pad-chip);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  color: var(--ext-muted);
}
.ext-geml__done .ext-icon {
  color: var(--ext-verdict-run);
}
.ext-geml__outside {
  display: grid;
  gap: 6px;
  margin-top: var(--ext-space-1);
}
.ext-geml__outside h4 {
  margin: 0;
  color: var(--ext-muted);
  font: normal var(--ext-text-xs) var(--ext-font-body);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.ext-geml__out-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-chip);
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, var(--ext-verdict-skip) 11%, var(--ext-well));
}
.ext-geml__out-card[data-item] {
  background: color-mix(in srgb, var(--ext-panel-raised) 85%, transparent);
}
.ext-geml__out-info {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  font-size: var(--ext-text-xs);
}
.ext-geml__out-info small {
  display: block;
  color: var(--ext-muted);
}
.ext-geml__restore {
  justify-self: start;
}
</style>
