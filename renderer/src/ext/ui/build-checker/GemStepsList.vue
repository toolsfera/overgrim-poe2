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
      <section
        v-for="(group, at) in first"
        :key="group.key"
        :class="at === 0 && 'ext-geml__now'"
      >
        <GemSkillHead :name="group.skill.name" :icon="group.skill.icon">
          <span v-if="at === 0">{{
            t("build_checker.gems.pending_count", queue.length)
          }}</span>
        </GemSkillHead>
        <ul>
          <GemStepRow
            v-for="(row, index) in group.rows"
            :key="row.key"
            :size="at === 0 && index === 0 ? 'big' : undefined"
            :line="row.line"
            :gem="row.gem"
            :mark="row.mark"
            :level="levelOf(row)"
          />
        </ul>
      </section>
    </template>

    <!-- Aberta: tudo, por habilidade, como a tela do jogo mostra. -->
    <ol v-else class="ext-geml__list">
      <li v-for="(card, index) in todo" :key="card.key">
        <GemSkillHead
          :name="card.name"
          :icon="card.icon"
          :order="index + 1"
          :title="card.english"
        >
          <template v-if="card.missing">
            <small :title="card.cut?.hint">{{ shortLevel(card.tier) }}</small>
            <GemCopyButton
              :name="card.cutName"
              :hint="card.cut?.hint || card.english"
            />
          </template>
        </GemSkillHead>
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
import GemSkillHead from "./GemSkillHead.vue";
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
import { bySkill, useGemQueue, type GemQueueRow } from "./use-gem-queue";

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

/** A troca de agora e as três seguintes. */
const FIRST = 4;
const first = computed(() => bySkill(queue.value.slice(0, FIRST)));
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
/* As trocas entram um pouco para dentro: são da habilidade da faixa de cima. */
.ext-geml ul {
  --row-in: calc(var(--ext-space-4) + var(--ext-space-3));
}
.ext-geml__now ul {
  background: linear-gradient(
    90deg,
    transparent,
    color-mix(in srgb, var(--ext-bronze) 16%, transparent)
  );
}
.ext-geml h4 {
  color: var(--ext-ink);
  font: normal var(--ext-text-md) var(--ext-font-display);
}
.ext-geml__outside {
  background: color-mix(in srgb, var(--ext-ink) 5%, transparent);
}
.ext-geml .ext-geml__miss {
  padding: var(--ext-space-2) var(--ext-space-4) 0
    calc(var(--ext-space-4) + var(--ext-space-3));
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
