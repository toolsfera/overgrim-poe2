<template>
  <AppTopicBand
    :title="t('map_session.how')"
    :note="t('map_session.how_note', [STEPS.length])"
  >
    <ol class="ext-sess-intro">
      <li v-for="(step, i) in STEPS" :key="step">
        <b>{{ i + 1 }}</b>
        <div>
          <strong>{{ t(`map_session.intro.${step}.title`) }}</strong>
          <p>{{ t(`map_session.intro.${step}.text`) }}</p>
        </div>
      </li>
    </ol>
  </AppTopicBand>
</template>

<script lang="ts">
export default { name: "ExtSessionIntro" };
</script>

<script setup lang="ts">
import { AppTopicBand } from "../components";
import { useExtI18n } from "../i18n";

/** Sem nenhuma sessão ainda: o que ela faz, em vez de uma aba vazia. */
const { t } = useExtI18n();
const STEPS = ["start", "play", "money", "compare"];
</script>

<style scoped>
.ext-sess-intro {
  display: grid;
  gap: var(--ext-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-sess-intro li {
  display: grid;
  grid-template-columns: 1.5rem minmax(0, 1fr);
  gap: var(--ext-space-3);
}
.ext-sess-intro b {
  color: var(--ext-gold);
  font: normal 1.375rem/1.1 var(--ext-font-display);
  text-align: center;
}
.ext-sess-intro strong {
  color: var(--ext-ink);
  font-size: var(--ext-text-lg);
  font-weight: 600;
}
.ext-sess-intro p {
  margin: 0;
  color: var(--ext-muted);
  line-height: 1.55;
}
</style>
