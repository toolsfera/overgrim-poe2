<template>
  <section v-for="group in groups" :key="group.id" class="ext-objs">
    <header>
      <h3>{{ t(`endgame.groups.${group.id}`) }}</h3>
      <span>{{ t("endgame.progress", [group.done, group.rows.length]) }}</span>
    </header>
    <p v-if="group.hint">{{ group.hint }}</p>
    <ul>
      <li
        v-for="row in group.rows"
        :key="row.id"
        :data-state="row.state"
        :data-next="row.id === next || undefined"
      >
        <img :src="endgameArt(row.art)" alt="" />
        <div class="ext-objs__text">
          <strong>{{ name(row.name) }}</strong>
          <small>{{ english(row.name) }}</small>
          <p><RichText :text="row.do" /></p>
          <div
            v-if="row.boss || (row.mechanic && canOpenMechanic)"
            class="ext-objs__links"
          >
            <button
              v-if="row.boss"
              type="button"
              class="ext-objs__more"
              @click="emit('boss', row.boss)"
            >
              {{ t("endgame.see_boss") }} <ExtIcon name="arrow-right" />
            </button>
            <button
              v-if="row.mechanic && canOpenMechanic"
              type="button"
              class="ext-objs__more"
              @click="emit('mechanic', row.mechanic)"
            >
              {{ t("endgame.see_mechanic") }} <ExtIcon name="arrow-right" />
            </button>
          </div>
        </div>
        <div class="ext-objs__side">
          <span v-if="row.id === next" class="ext-objs__next">{{
            t("endgame.next")
          }}</span>
          <span v-if="row.state === 'seen'" class="ext-objs__seen">{{
            t("endgame.seen")
          }}</span>
          <span v-if="row.gives">{{ say(row.gives) }}</span>
          <span v-for="item in row.items" :key="item" :title="item">
            <img :src="itemIcon(item)" alt="" />{{ localItemName(item) }}
          </span>
        </div>
        <ExtTick
          :on="row.state === 'done'"
          :label="t(row.state === 'done' ? 'endgame.undo' : 'endgame.done')"
          @click="setEndgameDone(char, row.id, row.state !== 'done')"
        />
      </li>
    </ul>
  </section>
</template>

<script lang="ts">
export default { name: "ExtEndgameObjectives" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { itemIcon, localItemName } from "../../adapters/ee2-data/crafting-text";
import {
  OBJECTIVE_GROUPS,
  type EndgameObjective,
} from "../../core/endgame/endgame";
import { objectiveState, type EndgameMarks } from "../../core/endgame/progress";
import { ExtIcon, ExtTick } from "../components";
import { useExtI18n } from "../i18n";
import { setEndgameDone } from "./endgame-store";
import RichText from "./RichText.vue";
import { endgameArt, useNames } from "./use-endgame-data";

/** O que fazer no Atlas, na ordem em que abre. Só o próximo passo tem cor; o que foi feito recua. */
const props = defineProps<{
  objectives: readonly EndgameObjective[];
  marks: EndgameMarks;
  char: string;
  canOpenMechanic?: boolean;
}>();
const emit = defineEmits<{ (e: "boss" | "mechanic", id: string): void }>();
const { t } = useExtI18n();
const { say, name, english } = useNames();

const rows = computed(() =>
  props.objectives.map((o) => ({
    ...o,
    state: objectiveState(o, props.marks),
  })),
);
const next = computed(
  () => rows.value.find((r) => r.group === "path" && r.state !== "done")?.id,
);
const groups = computed(() =>
  OBJECTIVE_GROUPS.map((id) => {
    const list = rows.value.filter((r) => r.group === id);
    return {
      id,
      rows: list,
      done: list.filter((r) => r.state === "done").length,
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
  gap: var(--ext-space-2);
}
.ext-objs + .ext-objs {
  margin-top: var(--ext-space-3);
}
.ext-objs :is(h3, p, ul) {
  margin: 0;
  padding: 0;
}
.ext-objs > header {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-3);
  color: var(--ext-muted);
}
.ext-objs h3 {
  color: var(--ext-gold);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-objs > p {
  color: var(--ext-muted);
}
.ext-objs ul {
  display: grid;
  grid-template-columns: repeat(
    auto-fill,
    minmax(min(100%, max(34rem, 45%)), 1fr)
  );
  gap: var(--ext-space-2) var(--ext-space-3);
  list-style: none;
}
.ext-objs li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border-inline-start: 5px solid var(--ext-field-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-objs li[data-next] {
  border-color: var(--ext-verdict-caution);
  background: linear-gradient(
    100deg,
    color-mix(in srgb, var(--ext-verdict-caution) 20%, var(--ext-bg)),
    color-mix(in srgb, var(--ext-verdict-caution) 3%, var(--ext-bg)) 60%
  );
}
.ext-objs li[data-state="done"]:not(:hover, :focus-within) {
  opacity: var(--ext-dim);
}
.ext-objs li > img {
  flex: none;
  width: 3.25rem;
  height: 3.25rem;
  object-fit: contain;
}
.ext-objs__text {
  flex: 1;
  min-width: 0;
}
.ext-objs__text strong {
  font-size: 1.0625rem;
  font-weight: 600;
}
.ext-objs__text small {
  margin-inline-start: var(--ext-space-2);
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-objs__text p {
  margin-top: var(--ext-space-1);
  line-height: 1.45;
}
.ext-objs__links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-1) var(--ext-space-3);
  margin-top: var(--ext-space-1);
}
.ext-objs__more {
  color: var(--ext-muted);
  font-size: 0.875rem;
}
.ext-objs__more:hover {
  color: var(--ext-gold);
}
.ext-objs__side {
  display: grid;
  flex: 0 0 11.5rem;
  gap: var(--ext-space-1);
  font-size: 0.875rem;
}
.ext-objs__side > span:has(img) {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-objs__side img {
  width: 1.75rem;
  height: 1.75rem;
  object-fit: contain;
}
.ext-objs__next {
  color: var(--ext-verdict-caution);
  font-family: var(--ext-font-display);
  font-size: 1rem;
}
.ext-objs__seen {
  color: var(--ext-muted);
}
@container (max-width: 34rem) {
  .ext-objs li {
    flex-wrap: wrap;
  }
  .ext-objs__side {
    flex-basis: calc(100% - 3rem);
  }
}
</style>
