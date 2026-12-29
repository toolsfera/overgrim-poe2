<template>
  <ExtNow
    class="ext-atlas__now"
    :eyebrow="
      now
        ? t('endgame.atlas.now', [steps.indexOf(now) + 1, steps.length])
        : t('endgame.atlas.route_done')
    "
    :title="now ? name(now.target.name) : t('endgame.atlas.rest')"
    :note="now ? english(now.target.name) : undefined"
    :image="now ? passiveIcon(now.target.icon) : undefined"
  >
    <p>{{ say(now ? now.why : guide.rest) }}</p>
    <template #side>
      <div class="ext-atlas__count">
        <strong>{{ spent }}</strong>
        <span>{{ t("endgame.atlas.of", [guide.total]) }}</span>
      </div>
    </template>
    <template v-if="now" #actions>
      <ExtButton
        variant="cta"
        icon="check"
        :label="t('endgame.atlas.took', now.path.length)"
        @click="mark(now, true)"
      />
    </template>
  </ExtNow>

  <section v-if="now" class="ext-part">
    <h4>{{ t("endgame.atlas.take", now.path.length) }}</h4>
    <ExtCells round :cells="now.path.map(cellOf)" />
  </section>

  <section class="ext-part">
    <h4>{{ t("endgame.atlas.map") }}</h4>
    <AtlasTreeMap
      :tree="tree"
      :done="taken"
      :now="nowIds"
      :steps="stepAt"
      :picked="picked?.id"
      @pick="pickedId = $event"
    />
    <ul class="ext-atlas__key">
      <li data-state="done">{{ t("endgame.atlas.key_done") }}</li>
      <li data-state="now">{{ t("endgame.atlas.key_now") }}</li>
      <li data-state="rest">{{ t("endgame.atlas.key_rest") }}</li>
    </ul>
    <ExtCells v-if="picked" round :cells="[cellOf(picked)]" />
    <template v-if="picked?.options.length">
      <small>{{ t("endgame.atlas.options") }}</small>
      <ExtCells :cells="optionCells(picked)" />
    </template>
  </section>

  <ExtBand
    :title="t('endgame.atlas.route')"
    :note="t('endgame.atlas.route_hint')"
  >
    <table class="ext-table ext-table--stack ext-table--top">
      <thead>
        <tr>
          <th>{{ t("endgame.atlas.step") }}</th>
          <th>{{ t("endgame.atlas.why") }}</th>
          <th>{{ t("endgame.atlas.path") }}</th>
          <th class="ext-table__num">{{ t("endgame.atlas.total") }}</th>
          <th>{{ t("endgame.atlas.have") }}</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(step, i) in steps"
          :key="step.target.id"
          :data-on="step === now"
        >
          <th scope="row">
            {{ i + 1 }}. {{ name(step.target.name) }}
            <small>{{ english(step.target.name) }}</small>
          </th>
          <td :data-label="t('endgame.atlas.why')">{{ say(step.why) }}</td>
          <td :data-label="t('endgame.atlas.path')">
            {{ step.path.map((node) => name(node.name)).join(" → ") }}
          </td>
          <td class="ext-table__num">{{ step.total }}</td>
          <td :data-label="t('endgame.atlas.have')">
            <ExtTick
              :on="isDone(step)"
              :label="t(isDone(step) ? 'endgame.undo' : 'endgame.done')"
              @click="mark(step, !isDone(step))"
            />
          </td>
        </tr>
      </tbody>
    </table>
    <p class="ext-atlas__muted">{{ say(guide.rest) }}</p>
  </ExtBand>

  <ExtBand
    :title="t('endgame.atlas.points')"
    :note="t('endgame.atlas.points_hint')"
  >
    <table class="ext-table ext-table--stack ext-table--top">
      <thead>
        <tr>
          <th>{{ t("endgame.atlas.from") }}</th>
          <th>{{ t("endgame.atlas.note") }}</th>
          <th class="ext-table__num">{{ t("endgame.atlas.gives") }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in guide.points" :key="row.from.en">
          <th scope="row">{{ say(row.from) }}</th>
          <td :data-label="t('endgame.atlas.note')">{{ say(row.note) }}</td>
          <td class="ext-table__num">{{ say(row.gives) }}</td>
        </tr>
      </tbody>
    </table>
  </ExtBand>

  <ExtBand
    :title="t('endgame.atlas.choices')"
    :note="t('endgame.atlas.choices_hint')"
  >
    <table class="ext-table ext-table--stack ext-table--top">
      <thead>
        <tr>
          <th>{{ t("endgame.atlas.choice") }}</th>
          <th>{{ t("endgame.atlas.climbing") }}</th>
          <th>{{ t("endgame.atlas.strong") }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in choices" :key="row.node.id">
          <th scope="row">
            {{ name(row.node.name) }}
            <small>{{ english(row.node.name) }}</small>
          </th>
          <td :data-label="t('endgame.atlas.climbing')">
            <strong>{{ optionName(row.first) }}</strong>
            <small>{{ optionText(row.first) }}</small>
          </td>
          <td :data-label="t('endgame.atlas.strong')">
            <template v-if="row.later">
              <strong>{{ optionName(row.later) }}</strong>
              <small>{{ optionText(row.later) }}</small>
            </template>
            <template v-else>{{ t("endgame.atlas.same") }}</template>
          </td>
        </tr>
      </tbody>
    </table>
  </ExtBand>

  <ExtBand
    :title="t('endgame.atlas.trees')"
    :note="t('endgame.atlas.trees_hint')"
  >
    <ExtCells :cells="trees" />
  </ExtBand>
</template>

<script lang="ts">
export default { name: "ExtEndgameAtlas" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import {
  atlasRoute,
  type AtlasNode,
  type AtlasOption,
  type AtlasTree,
} from "../../core/endgame/atlas-tree";
import type { AtlasGuide } from "../../core/endgame/guide";
import type { LeagueMechanic } from "../../core/endgame/endgame";
import type { EndgameMarks } from "../../core/endgame/progress";
import {
  ExtBand,
  ExtButton,
  ExtCells,
  ExtNow,
  ExtTick,
  type ExtCell,
} from "../components";
import { useExtI18n } from "../i18n";
import { passiveIcon } from "../passive-icon";
import AtlasTreeMap from "./AtlasTreeMap.vue";
import { setEndgameDone } from "./endgame-store";
import { endgameArt, useNames } from "./use-endgame-data";

/** A árvore principal do Atlas: o que pegar agora, em que ordem, e de onde vêm os pontos. */
const props = defineProps<{
  guide: AtlasGuide;
  tree: AtlasTree;
  mechanics: readonly LeagueMechanic[];
  marks: EndgameMarks;
  char: string;
}>();
const { t, locale } = useExtI18n();
const { say, name, english } = useNames();

const steps = computed(() => {
  const why = new Map(props.guide.route.map((r) => [r.target, r.why]));
  return atlasRoute(props.tree, props.guide.route).map((step) => ({
    ...step,
    why: why.get(step.target.name.en)!,
  }));
});
type Step = (typeof steps.value)[number];
const markOf = (step: Step) => `atlas:${step.target.id}`;
const isDone = (step: Step) => props.marks.done.includes(markOf(step));
const now = computed(() => steps.value.find((step) => !isDone(step)));
const taken = computed(
  () =>
    new Set(
      steps.value.filter(isDone).flatMap((step) => step.path.map((n) => n.id)),
    ),
);
const spent = computed(() => taken.value.size);
const nowIds = computed(() => new Set(now.value?.path.map((n) => n.id)));
const stepAt = computed(
  () => new Map(steps.value.map((step, i) => [step.target.id, i + 1])),
);
const mark = (step: Step, on: boolean) =>
  setEndgameDone(props.char, markOf(step), on);

const pickedId = ref<number>();
const picked = computed(() => props.tree.nodes.get(pickedId.value ?? 0));

const linesOf = ({ text }: AtlasOption) =>
  locale.value === "pt" ? text.pt : text.en;
const cellOf = (node: AtlasNode): ExtCell => ({
  key: node.id,
  title: name(node.name),
  note: english(node.name),
  image: passiveIcon(node.icon),
  lines: linesOf(node),
});
/** "A Jornada Adiante: Raridade" vira "Raridade": o nó já está escrito ao lado. */
const optionName = (option: AtlasOption) =>
  name(option.name).split(": ").at(-1)!;
const optionText = (option: AtlasOption) => linesOf(option).join(". ");
const optionCells = (node: AtlasNode): ExtCell[] =>
  node.options.map((option) => ({
    key: option.name.en,
    title: optionName(option),
    lines: linesOf(option),
  }));
const choices = computed(() => {
  const nodes = [...props.tree.nodes.values()];
  return props.guide.choices.flatMap(({ node: id, first, later }) => {
    const node = nodes.find((n) => n.name.en === id);
    const option = (text?: string) =>
      node?.options.find((o) => o.name.en === text);
    const best = option(first);
    return node && best ? [{ node, first: best, later: option(later) }] : [];
  });
});
const trees = computed(() =>
  props.guide.trees.map(({ mechanic, place, points }): ExtCell => {
    const text = props.mechanics.find((m) => m.id === mechanic)?.name;
    return {
      key: mechanic,
      title: text ? name(text) : mechanic,
      note: t("endgame.atlas.tree_points", [points]),
      image: endgameArt(mechanic),
      lines: [
        place
          ? t("endgame.atlas.tree_place", [name(place)])
          : t("endgame.atlas.tree_bosses"),
      ],
    };
  }),
);
</script>

<style scoped>
.ext-atlas__now :deep(.ext-now__row > img) {
  border-radius: 50%;
}
.ext-atlas__count {
  display: grid;
  justify-items: center;
}
.ext-atlas__count strong {
  color: var(--ext-gold);
  font: normal 3rem/1 var(--ext-font-display);
}
.ext-atlas__count span,
.ext-atlas__muted {
  color: var(--ext-muted);
}
.ext-atlas__muted {
  margin: 0;
}
.ext-atlas__key {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-1) var(--ext-space-4);
  margin: 0;
  padding: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  list-style: none;
}
.ext-atlas__key li::before {
  display: inline-block;
  width: 0.625rem;
  height: 0.625rem;
  margin-inline-end: var(--ext-space-1);
  border: 2px solid var(--ext-field-line);
  border-radius: 50%;
  content: "";
}
.ext-atlas__key [data-state="done"]::before {
  border-color: var(--ext-verdict-run);
}
.ext-atlas__key [data-state="now"]::before {
  border-color: var(--ext-verdict-caution);
}
.ext-table small {
  display: block;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-table td strong {
  font-weight: normal;
}
</style>
