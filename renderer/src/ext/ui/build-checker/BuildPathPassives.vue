<template>
  <div class="ext-ppath">
    <p>{{ t("build_path.passives.intro") }}</p>
    <div class="ext-ppath__search">
      <span>{{ t("build_path.passives.search") }}</span>
      <code>{{ term }}</code>
      <AppButton
        small
        icon="copy"
        :label="
          t(copied ? 'build_path.passives.copied' : 'build_path.passives.copy')
        "
        @click="copy"
      />
    </div>

    <section>
      <header>
        <h4>{{ t("build_path.passives.notables") }}</h4>
        <AppSelect v-model="className" :options="classes" />
      </header>
      <ul v-if="notables.length">
        <li v-for="node in notables" :key="node.id">
          <strong>{{ node.name }}</strong>
          <small>{{ t("build_path.passives.points", [node.points]) }}</small>
          <span v-for="line in node.stats" :key="line">{{ line }}</span>
        </li>
      </ul>
      <p v-else>{{ t("build_path.passives.none") }}</p>
    </section>

    <section>
      <h4>{{ t("build_path.passives.ascendancies") }}</h4>
      <ul>
        <li v-for="item in ascendancies" :key="item.name">
          <strong>{{ item.name }}</strong>
          <small>{{ item.className }}</small>
          <span>{{ item.notable }}</span>
          <span v-for="line in item.stats" :key="line">{{ line }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<script lang="ts">
export default { name: "ExtBuildPathPassives" };
</script>

<script setup lang="ts">
import { computed, ref, shallowRef } from "vue";
import { translateStatLines } from "../../adapters/ee2-data/crafting-text";
import { loadPassiveTree } from "../../adapters/ext-data/load-crafting-data";
import { baseClassOf } from "../../core/build-checker/live-match";
import type { BuildPath } from "../../core/build-plan/build-paths";
import type { PassiveTree } from "../../core/build-plan/passive-tree";
import { AppButton, AppSelect } from "../components";
import { gameLocale } from "../game-names";
import { useExtI18n } from "../i18n";
import { campaignLive } from "../reference/campaign-live";

/**
 * Passivas sem árvore pronta: o que escrever na busca da árvore do jogo, que acende os pontos do tipo, os
 * notáveis mais perto do começo da classe e as ascendências que combinam.
 */
const props = defineProps<{ id: string; path: BuildPath }>();
const { t } = useExtI18n();

const tree = shallowRef<PassiveTree>();
loadPassiveTree()
  .then((result) => (tree.value = result.unwrapOr(undefined)))
  .catch(() => undefined);

/** Nome como o jogo mostra, no idioma do cliente. */
function nodeName(id: string): string {
  const node = tree.value?.byId.get(id);
  return node ? (gameLocale() === "pt" ? node.namePt : node.name) : "";
}

/** O nome da ascendência no jogo; sem tradução nos dados, fica o inglês. */
function localName(name: string): string {
  if (gameLocale() !== "pt") {
    return name;
  }

  for (const node of tree.value?.byId.values() ?? []) {
    if (node.name === name) {
      return node.namePt;
    }
  }

  return name;
}

const texts = (stats: string[]) =>
  translateStatLines(stats).map((line) => line.text);

const chosen = ref<string>();
const className = computed({
  get: () =>
    chosen.value ??
    baseClassOf(campaignLive.charClass) ??
    props.path.ascendancies[0]?.className ??
    "",
  set: (name: string) => (chosen.value = name),
});
const classLabel = (name: string) => t(`build_path.classes.${name}`);
const classes = computed(() =>
  Object.keys(props.path.passives).map((name) => ({
    value: name,
    label: classLabel(name),
  })),
);
const notables = computed(() =>
  (props.path.passives[className.value] ?? []).map((node) => ({
    id: node.id,
    name: nodeName(node.id),
    points: node.points,
    stats: texts(node.stats),
  })),
);
const ascendancies = computed(() =>
  props.path.ascendancies.map(({ name, className, notable }) => ({
    name: localName(name),
    className: classLabel(className),
    notable: nodeName(notable.id),
    stats: texts(notable.stats),
  })),
);

/** No idioma do jogo: é ele que procura. */
const TERMS: Record<string, { pt: string; en: string }> = {
  minions: { pt: "lacaio", en: "minion" },
  lightning: { pt: "elétric", en: "lightning" },
  fire: { pt: "fogo", en: "fire" },
  cold: { pt: "frio", en: "cold" },
  chaos: { pt: "caos", en: "chaos" },
  bow: { pt: "projét", en: "projectile" },
  melee: { pt: "corpo a corpo", en: "melee" },
  crit: { pt: "crítico", en: "critical" },
};
const term = computed(() => TERMS[props.id]?.[gameLocale()] ?? "");
const copied = ref(false);

async function copy() {
  await navigator.clipboard.writeText(term.value);
  copied.value = true;
  setTimeout(() => (copied.value = false), 2000);
}
</script>

<style scoped>
.ext-ppath,
.ext-ppath section {
  display: grid;
  gap: var(--ext-space-3);
}
.ext-ppath p {
  margin: 0;
  color: var(--ext-muted);
}
.ext-ppath__search,
.ext-ppath header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-3);
}
.ext-ppath code {
  padding: var(--ext-pad-chip);
  border: 1px solid var(--ext-field-line);
  border-radius: var(--ext-radius);
  background: var(--ext-field);
  font-family: var(--ext-font-body);
}
.ext-ppath h4 {
  margin: 0;
  color: var(--ext-gold);
  font: normal 1rem var(--ext-font-display);
}
.ext-ppath ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr));
  gap: var(--ext-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-ppath li {
  display: grid;
  align-content: start;
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  font-size: 0.875rem;
  line-height: 1.45;
}
.ext-ppath strong {
  font: normal 1rem/1.3 var(--ext-font-display);
}
.ext-ppath small {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
</style>
