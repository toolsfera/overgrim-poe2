<template>
  <ol class="ext-sess-intro">
    <li v-for="(step, i) in STEPS" :key="step.id">
      <img :src="widgetImage(step.art)" alt="" />
      <div>
        <h3>{{ i + 1 }}. {{ t(`map_session.intro.${step.id}.title`) }}</h3>
        <p>{{ t(`map_session.intro.${step.id}.text`) }}</p>
      </div>
    </li>
  </ol>
</template>

<script lang="ts">
export default { name: "ExtSessionIntro" };
</script>

<script setup lang="ts">
import { widgetImage } from "../dock/widget-icons";
import { useExtI18n } from "../i18n";

/** Sem nenhuma sessão ainda: o que ela faz, em vez de uma aba vazia. */
const { t } = useExtI18n();
const STEPS = [
  { id: "start", art: "timer" },
  { id: "play", art: "ext-map-session" },
  { id: "money", art: "ext-currency-exchange" },
  { id: "compare", art: "ext-unique-ranking" },
];
</script>

<style scoped>
.ext-sess-intro {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: var(--ext-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-sess-intro li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-sess-intro img {
  flex: none;
  width: 5rem;
  height: 5rem;
  object-fit: contain;
}
.ext-sess-intro h3 {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.ext-sess-intro p {
  margin: 0;
  color: var(--ext-muted);
  font-size: 1rem;
  line-height: 1.4;
}
</style>
