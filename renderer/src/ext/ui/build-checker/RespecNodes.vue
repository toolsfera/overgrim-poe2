<template>
  <section class="ext-respec">
    <h4 v-if="titled || note" class="ext-respec__title">
      <template v-if="titled">{{
        t("build_step.respec.title", { level: respec.atLevel })
      }}</template>
      <AppIcon
        name="info"
        v-if="note"
        class="ext-respec__info"
        role="img"
        :title="note"
        :aria-label="note"
      />
    </h4>
    <div class="ext-respec__sides">
      <div v-for="side in sides" :key="side.kind" class="ext-respec__side">
        <h5>{{ t(`build_step.respec.${side.kind}`) }}</h5>
        <ul>
          <li
            v-for="{ node, count } in side.rows"
            :key="node.name"
            :data-notable="node.notable || undefined"
          >
            <AppIcon
              :name="side.kind === 'take' ? 'plus' : 'minus'"
              :data-kind="side.kind === 'take' ? 'add' : 'remove'"
            />
            <span
              >{{ nameOf(node) }}
              <small v-if="nameOf(node) !== node.name">{{
                node.name
              }}</small></span
            >
            <span v-if="count > 1" class="ext-respec__count">×{{ count }}</span>
          </li>
        </ul>
        <p v-if="side.hidden" class="ext-respec__note">
          {{ t("build_step.respec.more", { n: side.hidden }, side.hidden) }}
        </p>
      </div>
    </div>
    <p v-if="respec.first.length" class="ext-respec__warn">
      {{ t("build_step.respec.first", { nodes: firstNames }) }}
    </p>
  </section>
</template>

<script setup lang="ts">
import AppIcon from "../components/ui/AppIcon.vue";
import { computed } from "vue";
import {
  groupNodes,
  type GuideRespec,
} from "../../core/build-plan/guide-respec";
import type { PassiveNode } from "../../core/build-plan/passive-tree";
import { gameLocale } from "../game-names";
import { useExtI18n } from "../i18n";

/** Os nós que o guia manda devolver e os que entram no lugar, no cartão da etapa. */
const props = defineProps<{
  respec: GuideRespec;
  /** Já há outro título no cartão: esta parte diz o seu. */
  titled: boolean;
  /** Overlay aberto: mostra a lista inteira. */
  all: boolean;
  source: "build" | "stale" | "no_build";
}>();
const { t } = useExtI18n();

/** Por cima do jogo, só o começo de um respec grande. */
const SHORT = 5;

const nameOf = (node: PassiveNode) =>
  gameLocale() === "pt" ? node.namePt : node.name;
const sides = computed(() =>
  (["leave", "take"] as const)
    .map((kind) => {
      const groups = groupNodes(props.respec[kind]);
      const rows = props.all ? groups : groups.slice(0, SHORT);
      const shown = rows.reduce((sum, row) => sum + row.count, 0);
      return { kind, rows, hidden: props.respec[kind].length - shown };
    })
    .filter((side) => side.rows.length),
);
/** De onde veio a lista, quando não é da build em dia; só dá para ler com o mouse. */
const note = computed(() =>
  props.all && props.source !== "build"
    ? t(`build_step.respec.${props.source}`)
    : "",
);
const firstNames = computed(() => props.respec.first.map(nameOf).join(", "));
</script>

<style scoped>
.ext-respec {
  display: grid;
  flex: 2 1 25rem;
  align-content: start;
  gap: var(--ext-space-2);
}
.ext-respec__sides {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2) var(--ext-space-4);
}
.ext-respec__title {
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
}
.ext-respec__info {
  margin-left: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-respec small {
  display: block;
}
.ext-respec h5,
.ext-respec small,
.ext-respec__note,
.ext-respec__count {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-respec__side {
  display: grid;
  flex: 1 1 10rem;
  align-content: start;
  gap: var(--ext-space-1);
}
.ext-respec li {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  line-height: 1.2;
}
.ext-respec li[data-notable] {
  color: var(--ext-gold);
}
.ext-respec .ext-icon[data-kind="add"] {
  color: var(--ext-verdict-run);
}
.ext-respec .ext-icon[data-kind="remove"] {
  color: var(--ext-verdict-skip);
}
.ext-respec__warn {
  color: var(--ext-verdict-caution);
  font-size: var(--ext-text-sm);
}
</style>
