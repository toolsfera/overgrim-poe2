<template>
  <AppNextActionBanner
    v-if="next"
    :image="endgameArt(next.art)"
    :eyebrow="t('endgame.now')"
    :title="name(next.name)"
  >
    <p><RichText :text="next.do" /></p>
    <template v-if="next.gives || next.items?.length" #side>
      <div class="ext-objs__gives">
        <small>{{ t("endgame.you_get") }}</small>
        <ObjectiveGives :gives="next.gives" :items="next.items" />
      </div>
    </template>
    <template #actions>
      <AppButton
        v-if="next.boss"
        icon="boss"
        :label="t('endgame.see_boss')"
        @click="emit('boss', next.boss)"
      />
      <AppButton
        v-if="next.mechanic && canOpenMechanic"
        icon="book"
        :label="t('endgame.see_mechanic')"
        @click="emit('mechanic', next.mechanic)"
      />
      <AppButton
        variant="cta"
        icon="check"
        :label="t('endgame.mark')"
        :title="t('endgame.done')"
        @click="setEndgameDone(char, next.id, true)"
      />
    </template>
  </AppNextActionBanner>

  <AppTopicBand
    v-for="group in groups"
    :key="group.id"
    :title="t(`endgame.groups.${group.id}`)"
    :note="group.count"
    :progress="group.progress"
  >
    <template v-if="group.hint" #note>
      <small>{{ group.hint }}</small>
    </template>
    <ul class="ext-objs">
      <AppChecklistStep
        v-for="row in group.rows"
        :key="row.id"
        :image="endgameArt(row.art)"
        :title="name(row.name)"
        :done="row.state === 'done'"
      >
        <p>
          <RichText :text="row.do" />
          <button
            v-if="row.boss"
            type="button"
            class="ext-objs__more"
            @click="emit('boss', row.boss)"
          >
            {{ t("endgame.see_boss") }} <AppIcon name="arrow-right" />
          </button>
          <button
            v-if="row.mechanic && canOpenMechanic"
            type="button"
            class="ext-objs__more"
            @click="emit('mechanic', row.mechanic)"
          >
            {{ t("endgame.see_mechanic") }} <AppIcon name="arrow-right" />
          </button>
        </p>
        <template
          v-if="row.gives || row.items?.length || row.state === 'seen'"
          #side
        >
          <small v-if="row.state === 'seen'">{{ t("endgame.seen") }}</small>
          <ObjectiveGives :gives="row.gives" :items="row.items" />
        </template>
        <template #end>
          <AppCompletionCheck
            :on="row.state === 'done'"
            :label="t(row.state === 'done' ? 'endgame.undo' : 'endgame.done')"
            @click="setEndgameDone(char, row.id, row.state !== 'done')"
          />
        </template>
      </AppChecklistStep>
    </ul>
  </AppTopicBand>
</template>

<script lang="ts">
export default { name: "ExtEndgameObjectives" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import {
  OBJECTIVE_GROUPS,
  type EndgameObjective,
} from "../../core/endgame/endgame";
import { objectiveState, type EndgameMarks } from "../../core/endgame/progress";
import {
  AppTopicBand,
  AppButton,
  AppIcon,
  AppNextActionBanner,
  AppChecklistStep,
  AppCompletionCheck,
} from "../components";
import { useExtI18n } from "../i18n";
import { setEndgameDone } from "./endgame-store";
import ObjectiveGives from "./ObjectiveGives.vue";
import RichText from "./RichText.vue";
import { endgameArt, useNames } from "./use-endgame-data";

/** O que fazer no Atlas, na ordem em que abre: o próximo passo no alto e as etapas embaixo. */
const props = defineProps<{
  objectives: readonly EndgameObjective[];
  marks: EndgameMarks;
  char: string;
  canOpenMechanic?: boolean;
}>();
const emit = defineEmits<{ (event: "boss" | "mechanic", id: string): void }>();
const { t } = useExtI18n();
const { name } = useNames();

const rows = computed(() =>
  props.objectives.map((objective) => ({
    ...objective,
    state: objectiveState(objective, props.marks),
  })),
);
const next = computed(() =>
  rows.value.find((row) => row.group === "path" && row.state !== "done"),
);
const groups = computed(() =>
  OBJECTIVE_GROUPS.map((id) => {
    const list = rows.value.filter((row) => row.group === id);
    const done = list.filter((row) => row.state === "done").length;
    return {
      id,
      rows: list.filter((row) => row.id !== next.value?.id),
      progress: done / list.length,
      count: t("endgame.progress", [done, list.length]),
      hint:
        id === "permanent"
          ? t("endgame.permanent_hint")
          : id === "masters"
            ? t("endgame.masters_hint")
            : "",
    };
  }),
);
</script>

<style scoped>
.ext-objs {
  display: grid;
  gap: var(--ext-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-objs small {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-objs__gives {
  display: grid;
  gap: var(--ext-space-1);
}
.ext-objs__more {
  margin-inline-start: var(--ext-space-1);
  color: var(--ext-ink);
  white-space: nowrap;
}
.ext-objs__more:hover {
  color: var(--ext-gold);
}
</style>
