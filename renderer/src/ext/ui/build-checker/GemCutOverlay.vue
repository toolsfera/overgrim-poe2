<template>
  <div class="ext-gemc">
    <GemStatusBar
      :capacity="capacity"
      :low="lowGems.length"
      :level="lowExpected"
    />

    <!-- Com a gema bruta na mão, o que dá para cortar com ela. -->
    <ol v-if="groups.length" class="ext-gemc__groups">
      <li v-for="group in groups" :key="group.key" :data-uncut="group.uncut">
        <div class="ext-gemc__uncut" :title="group.hint">
          <img v-if="group.icon" :src="group.icon" alt="" draggable="false" />
          <ExtIcon v-else name="minus" />
          <strong>{{ group.label }}</strong>
        </div>
        <ul>
          <GemStepRow
            v-for="row in group.rows"
            :key="row.key"
            :line="row.line"
            :gem="row.gem"
            :mark="row.mark"
            :skill="row.uncut === 'skill' ? undefined : row.skill.name"
            :selected="focused?.key === row.key"
            :act="`focus:${row.key}`"
            @pick="emit('focus-step', row.key)"
          />
        </ul>
      </li>
    </ol>
    <p v-else class="ext-gemc__empty">
      <ExtIcon name="check" />
      {{ t("build_checker.gems.pinned_done") }}
    </p>

    <!-- A gema em foco: o que faz, onde se corta e o nome para colar na busca do jogo. -->
    <section v-if="focused" class="ext-gemc__tip">
      <img
        v-if="focused.gem.icon"
        :src="focused.gem.icon"
        alt=""
        draggable="false"
      />
      <div>
        <strong :title="focused.gem.english">{{ focused.gem.name }}</strong>
        <p v-if="focused.gem.description">{{ focused.gem.description }}</p>
        <small v-if="focused.gem.groups && focused.gem.tier">{{
          t("build_checker.gems.cut.cut_in", {
            groups: focused.gem.groups,
            level: t("build_checker.gems.cut_level", [focused.gem.tier]),
          })
        }}</small>
        <p v-if="focusedAlert" class="ext-gemc__alert">
          <ExtIcon name="warning" /><span>{{ focusedAlert }}</span>
        </p>
      </div>
      <GemCopyButton
        v-if="!focused.line.leaving"
        :name="focused.gem.cutName"
        :label="t('build_checker.gems.copy_name')"
        :hint="focused.gem.english"
      />
    </section>

    <section v-if="pobOpen && target" class="ext-gemc__part">
      <p v-if="pobMessage">{{ pobMessage }}</p>
      <ul v-else>
        <GemStepRow
          v-for="item in pobState.items"
          :key="item.name"
          :line="{
            name: item.label,
            english: item.english,
            icon: item.icon,
            why: shortLevel(item.tier),
            gain: gainOf({ damage: item.gain, life: 0 }),
            flags: [],
          }"
          :gem="{ cutName: item.label, english: item.english }"
        />
      </ul>
    </section>

    <section v-if="outsideCards.length" class="ext-gemc__part">
      <h4>{{ t("build_checker.gems.outside.heading") }}</h4>
      <div
        v-for="card in outsideCards"
        :key="card.key"
        class="ext-gemc__outside"
      >
        <img v-if="card.icon" :src="card.icon" alt="" draggable="false" />
        <span>
          {{ card.name }}
          <small v-if="card.fromItem">{{
            t("build_checker.gems.outside.item_tag")
          }}</small>
        </span>
        <ExtButton
          small
          variant="ghost"
          :label="t('build_checker.gems.outside.accept')"
          :data-hud-act="`accept:${card.skillId}`"
          @click="acceptOutsideSkill(card.skillId)"
        />
      </div>
    </section>

    <p v-if="notesOpen && plainNotes" class="ext-gemc__part ext-gemc__notes">
      {{ plainNotes }}
    </p>

    <footer class="ext-gemc__foot">
      <ExtButton
        v-if="queue.length > FIRST"
        small
        variant="ghost"
        :aria-expanded="expanded"
        :label="
          expanded
            ? t('build_checker.gems.see_less')
            : t('build_checker.gems.see_all', [queue.length])
        "
        data-hud-act="expand"
        @click="emit('expand')"
      />
      <ExtButton
        v-if="target"
        small
        variant="ghost"
        icon="tip"
        :label="
          pobOpen
            ? t('build_checker.gems.cut.hide_supports')
            : t('build_checker.gems.cut.best_supports', {
                skill: focused?.skill.name,
              })
        "
        data-hud-act="pob-supports"
        @click="emit('toggle-pob', target.skillId, target.skillRef)"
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

<script lang="ts">
export default { name: "ExtGemCutOverlay" };
</script>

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
import GemStepRow from "./GemStepRow.vue";
import {
  acceptedOutsideCount,
  acceptOutsideSkill,
  restoreAllOutside,
} from "./accepted-outside-store";
import { useGemLine } from "./use-gem-line";
import { useGemPlan } from "./use-gem-plan";
import { useGemQueue, type GemQueueRow } from "./use-gem-queue";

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

/** O que falta fazer ao lado da tela de Lapidação, pelo nível da gema bruta que cada corte pede. */
const props = defineProps<{
  character: CharacterSnapshot;
  findings: Finding[];
  gems: Gem[];
  guideGems?: PlannedGem[];
  plan?: BuildPlan;
  focusedStepKey: string;
  pobOpen: boolean;
  pobState: PobSupportsState;
  notesOpen: boolean;
  /** Todas as trocas, não só as que mais valem. */
  expanded: boolean;
}>();

const emit = defineEmits<{
  (e: "focus-step", key: string): void;
  (e: "toggle-pob", skillId: string, skillRef: string): void;
  (e: "toggle-notes" | "expand"): void;
  (
    e: "active-target",
    target: { skillId: string; skillRef: string } | null,
  ): void;
}>();

const { t } = useExtI18n();
const { gainOf, alertOf, shortLevel } = useGemLine();
const { todo, outsideCards, capacity, lowGems, lowExpected, uncut } =
  useGemPlan(props);
const queue = useGemQueue(todo);

/** Quantas cabem sem cobrir a tela do jogo. */
const FIRST = 8;
const ORDER = { skill: 0, support: 1, none: 2 };

const groups = computed(() => {
  const rows = props.expanded ? queue.value : queue.value.slice(0, FIRST);
  const byUncut = new Map<string, GemQueueRow[]>();
  for (const row of rows) {
    const key = `${row.uncut}-${row.uncut === "none" ? 0 : row.gem.tier}`;
    byUncut.set(key, [...(byUncut.get(key) ?? []), row]);
  }
  return [...byUncut]
    .map(([key, list]) => {
      const [{ uncut: kind, gem }] = list;
      return {
        key,
        uncut: kind,
        tier: gem.tier,
        rows: list,
        icon: kind === "none" ? undefined : uncut.value[kind],
        label:
          kind === "none"
            ? t("build_checker.gems.cut.remove_group")
            : shortLevel(gem.tier) || t("build_checker.gems.cut.no_cut"),
        hint:
          kind === "none"
            ? undefined
            : t(`build_checker.gems.guide.uncut_${kind}`, [gem.tier]),
      };
    })
    .sort((a, b) => ORDER[a.uncut] - ORDER[b.uncut] || b.tier - a.tier);
});

const focused = computed(
  () =>
    queue.value.find((row) => row.key === props.focusedStepKey) ??
    queue.value[0],
);
const focusedAlert = computed(
  () => focused.value && alertOf(focused.value.line),
);
/** A habilidade da troca em foco, para perguntar ao PoB; a que ainda falta ele não mede. */
const target = computed(() => {
  const skill = focused.value?.skill;
  return skill?.skillId
    ? { skillId: skill.skillId, skillRef: skill.ref }
    : null;
});
watch(target, (now) => emit("active-target", now), { immediate: true });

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
/* De ponta a ponta da janelinha: as partes se separam pelo tom. */
.ext-gemc {
  margin-inline: calc(-1 * var(--ext-space-4));
}
.ext-gemc :is(h4, p, ol, ul) {
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-gemc > :deep(.ext-gemstatus) {
  padding: 0 var(--ext-space-4) var(--ext-space-2);
}
.ext-gemc__groups > li {
  display: grid;
  grid-template-columns: 4.25rem minmax(0, 1fr);
}
.ext-gemc__groups > li:nth-child(odd) {
  background: color-mix(in srgb, var(--ext-ink) 5%, transparent);
}
.ext-gemc__groups ul {
  align-self: center;
  min-width: 0;
}
.ext-gemc__uncut {
  display: grid;
  place-content: center;
  justify-items: center;
  padding: var(--ext-space-1);
  background: color-mix(in srgb, var(--ext-bronze) 16%, transparent);
}
[data-uncut="none"] > .ext-gemc__uncut {
  background: none;
  color: var(--ext-muted);
}
.ext-gemc__uncut img {
  width: 2rem;
  height: 2rem;
  object-fit: contain;
}
.ext-gemc__uncut strong {
  color: var(--ext-gold);
  font: normal var(--ext-text-md) var(--ext-font-display);
}
[data-uncut="none"] > .ext-gemc__uncut strong {
  color: inherit;
}
.ext-gemc__empty {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  color: var(--ext-muted);
}
.ext-gemc .ext-gemc__empty {
  padding: var(--ext-space-1) var(--ext-space-4);
}
.ext-gemc__empty .ext-icon {
  color: var(--ext-verdict-run);
}
.ext-gemc__tip {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: start;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-box);
  background: color-mix(in srgb, var(--ext-bronze) 14%, transparent);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  line-height: 1.4;
}
.ext-gemc__tip > img {
  width: 2rem;
  height: 2rem;
  object-fit: contain;
}
.ext-gemc__tip strong {
  color: var(--ext-ink);
  font-size: var(--ext-text-md);
}
.ext-gemc__alert {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-1);
  color: var(--ext-verdict-caution);
  white-space: pre-line;
}
.ext-gemc__part {
  padding: var(--ext-space-2) 0;
  color: var(--ext-muted);
}
.ext-gemc__part:nth-child(odd) {
  background: color-mix(in srgb, var(--ext-ink) 5%, transparent);
}
.ext-gemc__part > :is(h4, p),
.ext-gemc__outside {
  padding-inline: var(--ext-space-4);
}
.ext-gemc__part h4 {
  font: normal var(--ext-text-md) var(--ext-font-display);
}
.ext-gemc__outside {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  min-height: 2rem;
}
.ext-gemc__outside img {
  width: 1.25rem;
  height: 1.25rem;
  object-fit: contain;
}
.ext-gemc__outside span {
  flex: 1;
  min-width: 0;
  color: var(--ext-ink);
}
.ext-gemc__outside small {
  color: var(--ext-muted);
}
.ext-gemc .ext-gemc__notes {
  max-height: 7.5rem;
  padding: var(--ext-space-2) var(--ext-space-4);
  overflow: auto;
  white-space: pre-line;
}
.ext-gemc__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 var(--ext-space-1);
  padding: var(--ext-space-1) var(--ext-space-4) 0 var(--ext-space-2);
  color: var(--ext-muted);
}
.ext-gemc__foot > span {
  margin-inline-start: auto;
}
</style>
