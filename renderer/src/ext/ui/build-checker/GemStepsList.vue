<template>
  <div class="ext-geml">
    <GemStatusBar
      :capacity="capacity"
      :low="lowGems.length"
      :level="lowExpected"
    />

    <p v-if="!queue.length" class="ext-geml__done">
      <ExtIcon name="check" />
      {{ t("build_checker.gems.pinned_done") }}
    </p>

    <!-- Recolhida: a troca de agora em destaque e as próximas, para cobrir pouco do jogo. -->
    <template v-else-if="!expanded">
      <section class="ext-geml__now">
        <header>
          <img :src="now.skill.icon" alt="" draggable="false" />
          <h4>{{ now.skill.name }}</h4>
          <span>{{ t("build_checker.gems.pending_count", queue.length) }}</span>
        </header>
        <ul>
          <GemStepRow
            size="big"
            :line="now.line"
            :gem="now.gem"
            :mark="now.mark"
            :level="levelOf(now)"
          />
        </ul>
      </section>
      <ol v-if="next.length" class="ext-geml__next">
        <GemStepRow
          v-for="row in next"
          :key="row.key"
          :line="row.line"
          :gem="row.gem"
          :mark="row.mark"
          :level="levelOf(row)"
          :skill="row.skill.name"
        />
      </ol>
    </template>

    <!-- Aberta: tudo, por habilidade, como a tela do jogo mostra. -->
    <ol v-else class="ext-geml__list">
      <li v-for="(card, index) in todo" :key="card.key" class="ext-geml__card">
        <header :title="card.english">
          <b>{{ index + 1 }}</b>
          <img :src="card.icon" alt="" draggable="false" />
          <h4>{{ card.name }}</h4>
          <template v-if="card.missing">
            <small :title="card.cut?.hint">{{ shortLevel(card.tier) }}</small>
            <GemCopyButton
              :name="card.cutName"
              :hint="card.cut?.hint || card.english"
            />
          </template>
        </header>
        <p v-if="card.missing" class="ext-geml__miss">
          {{ t("build_checker.gems.get_skill") }} {{ card.becomes }}
        </p>
        <ul v-if="card.steps.length">
          <GemStepRow
            v-for="step in card.steps"
            :key="`${step.take?.ref}>${step.put?.ref}`"
            :line="lineOf(step)"
            :gem="step.put ?? step.take!"
            :mark="step.mark"
            :level="shortLevel(step.put?.tier)"
          />
        </ul>
      </li>
    </ol>

    <section v-if="outsideShown" class="ext-geml__outside">
      <h4 class="ext-caption">
        {{ t("build_checker.gems.outside.heading") }}
      </h4>
      <div v-for="card in outsideCards" :key="card.key" class="ext-geml__other">
        <GemSwapLine
          :name="card.name"
          :english="card.english"
          :icon="card.icon"
          :why="
            t(
              card.fromItem
                ? 'build_checker.gems.outside.from_item'
                : 'build_checker.gems.outside.slot_alert',
            )
          "
          :flags="[]"
        />
        <ExtButton
          small
          :label="t('build_checker.gems.outside.accept')"
          :data-hud-act="`accept:${card.skillId}`"
          @click="acceptOutsideSkill(card.skillId)"
        />
      </div>
    </section>

    <ExtButton
      v-if="acceptedOutsideCount > 0 && (expanded || !queue.length)"
      small
      variant="ghost"
      class="ext-geml__restore"
      :label="t('build_checker.gems.outside.restore', acceptedOutsideCount)"
      data-hud-act="restore-outside"
      @click="restoreAllOutside()"
    />
    <footer v-if="queue.length" class="ext-geml__foot">
      <ExtButton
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
      <span v-if="!expanded && outsideCards.length">{{
        t("build_checker.gems.outside.more", { n: outsideCards.length })
      }}</span>
    </footer>
  </div>
</template>

<script lang="ts">
export default { name: "ExtGemStepsList" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import type { Finding } from "../../core/build-checker/fundamentals";
import type { CharacterSnapshot } from "../../core/build-checker/types";
import type { PlannedGem } from "../../core/build-plan/types";
import type { Gem } from "../../core/reference/gems";
import { ExtButton, ExtIcon } from "../components";
import { useExtI18n } from "../i18n";
import GemCopyButton from "./GemCopyButton.vue";
import GemStatusBar from "./GemStatusBar.vue";
import GemStepRow from "./GemStepRow.vue";
import GemSwapLine from "./GemSwapLine.vue";
import {
  acceptedOutsideCount,
  acceptOutsideSkill,
  restoreAllOutside,
} from "./accepted-outside-store";
import { useGemLine } from "./use-gem-line";
import { useGemPlan } from "./use-gem-plan";
import { useGemQueue, type GemQueueRow } from "./use-gem-queue";

/** A lista fixa: a troca de agora e as próximas ou, aberta, todas por habilidade. */
const props = defineProps<{
  character: CharacterSnapshot;
  findings: Finding[];
  gems: Gem[];
  /** Gemas do guia na etapa do nível; sem guia, nada é comparado. */
  guideGems?: PlannedGem[];
  expanded: boolean;
}>();
const emit = defineEmits<{ (e: "expand"): void }>();
const { t } = useExtI18n();
const { lineOf, shortLevel } = useGemLine();
const { todo, outsideCards, capacity, lowGems, lowExpected } =
  useGemPlan(props);
const queue = useGemQueue(todo);

const NEXT = 3;
const now = computed(() => queue.value[0]);
const next = computed(() => queue.value.slice(1, 1 + NEXT));
/** O que sai não se corta: sem nível para mostrar. */
const levelOf = (row: GemQueueRow) =>
  row.line.leaving ? "" : shortLevel(row.gem.tier);
/** Recolhida, o que está fora do guia vira só um número; sem trocas, é o que resta fazer. */
const outsideShown = computed(
  () =>
    outsideCards.value.length > 0 && (props.expanded || !queue.value.length),
);
</script>

<style scoped>
/* De ponta a ponta da janelinha: as partes se separam pelo tom. */
.ext-geml {
  margin-inline: calc(-1 * var(--ext-space-4));
}
.ext-geml :is(ol, ul, h4, p) {
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-geml > :deep(.ext-gemstatus) {
  padding: 0 var(--ext-space-4) var(--ext-space-2);
}
.ext-geml h4 {
  flex: 1;
  min-width: 0;
  color: var(--ext-ink);
  font: normal var(--ext-text-md) var(--ext-font-display);
}
.ext-geml header {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-space-2) var(--ext-space-4) 0;
  color: var(--ext-muted);
}
.ext-geml header img {
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
}
.ext-geml header b {
  min-width: 1rem;
  color: var(--ext-gold);
  font: normal var(--ext-text-md) var(--ext-font-display);
  text-align: center;
}
.ext-geml__now {
  padding-bottom: var(--ext-space-1);
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--ext-bronze) 8%, transparent),
    color-mix(in srgb, var(--ext-bronze) 26%, transparent)
  );
}
.ext-geml__now h4 {
  font-size: var(--ext-text-lg);
}
.ext-geml__next,
.ext-geml__card:nth-child(odd),
.ext-geml__outside {
  background: color-mix(in srgb, var(--ext-ink) 5%, transparent);
}
.ext-geml__card {
  padding-bottom: var(--ext-space-1);
}
.ext-geml .ext-geml__miss {
  padding: 0 var(--ext-space-4) var(--ext-space-1);
  color: var(--ext-muted);
}
.ext-geml .ext-geml__done {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-space-1) var(--ext-space-4);
  color: var(--ext-muted);
}
.ext-geml__done .ext-icon {
  color: var(--ext-verdict-run);
}
.ext-geml__outside {
  padding: var(--ext-space-2) var(--ext-space-4);
}
.ext-geml__other {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  min-height: 2.5rem;
}
.ext-geml__restore {
  margin-inline: var(--ext-space-3);
}
.ext-geml__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
  padding: var(--ext-space-1) var(--ext-space-4) 0 var(--ext-space-2);
  color: var(--ext-muted);
}
</style>
