<template>
  <section
    v-if="notice"
    class="ext-gdata"
    :data-kind="notice.kind"
    role="status"
  >
    <ExtIcon :name="notice.kind === 'behind' ? 'warning' : 'refresh'" />
    <div class="ext-gdata__text">
      <strong>{{ title }}</strong>
      <span>{{ t(`game_data.${notice.kind}.text`) }}</span>
      <ul v-if="notice.kind !== 'behind' && notice.data.changes.length">
        <li v-for="change in notice.data.changes" :key="change.en">
          {{ localize(change, locale) }}
        </li>
      </ul>
    </div>
    <ExtButton
      v-if="notice.kind === 'ready'"
      variant="primary"
      icon="refresh"
      :label="t('game_data.use')"
      @click="useNewGameData"
    />
    <ExtButton
      v-else-if="notice.kind === 'behind'"
      icon="refresh"
      :loading="gameDataBusy"
      :label="t('game_data.search')"
      @click="searchGameData"
    />
    <ExtButton
      variant="ghost"
      icon="close"
      icon-only
      :label="t('game_data.dismiss')"
      @click="dismissNotice"
    />
  </section>
</template>

<script lang="ts">
export default { name: "ExtGameDataNotice" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { ExtButton, ExtIcon } from "../components";
import { localize, useExtI18n } from "../i18n";
import {
  currentNotice as notice,
  dismissNotice,
  gameDataBusy,
  noticeTitle,
  searchGameData,
  useNewGameData,
} from "./game-data-store";

/** Faixa no alto do painel: o jogo mudou de versão, ou há dados novos para usar. */
const { t, locale } = useExtI18n();
const title = computed(() =>
  notice.value ? noticeTitle(notice.value, t) : "",
);
</script>

<style scoped>
.ext-gdata {
  --tone: var(--ext-verdict-run);
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  margin: var(--ext-space-2) var(--ext-space-3) 0;
  padding: var(--ext-pad-row);
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, var(--tone) 14%, var(--ext-panel));
}
.ext-gdata[data-kind="behind"] {
  --tone: var(--ext-verdict-caution);
}
.ext-gdata > .ext-icon {
  flex: none;
  color: var(--tone);
  font-size: 1.25rem;
}
.ext-gdata__text {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 0 var(--ext-space-3);
  min-width: 0;
  line-height: 1.45;
}
.ext-gdata__text strong {
  font-weight: 600;
}
.ext-gdata__text span {
  color: var(--ext-muted);
}
.ext-gdata__text ul {
  flex-basis: 100%;
  margin: var(--ext-space-1) 0 0;
  padding: 0;
  list-style: none;
}
</style>
