<template>
  <section
    v-if="notice"
    class="ext-gdata"
    :data-kind="notice.kind"
    role="status"
  >
    <ExtIcon :name="icon" />
    <div class="ext-gdata__text">
      <strong>{{ title }}</strong>
      <span>{{ t(`game_data.${notice.kind}.text`) }}</span>
    </div>
    <ExtButton
      v-if="notice.kind === 'ready'"
      variant="primary"
      icon="refresh"
      :label="t('game_data.use')"
      @click="useNewGameData"
    />
    <template v-else-if="notice.kind === 'app'">
      <ExtButton
        v-if="appReady"
        variant="primary"
        icon="refresh"
        :label="t('game_data.restart')"
        @click="restartApp"
      />
      <ExtButton
        v-else
        variant="primary"
        :href="APP_RELEASES_URL"
        :label="t('game_data.download')"
      />
    </template>
    <ExtButton
      v-else-if="notice.kind === 'behind'"
      icon="refresh"
      :loading="gameDataBusy"
      :label="t('game_data.search')"
      @click="searchGameData"
    />
    <ExtButton
      v-else
      variant="ghost"
      :href="APP_CHANGES_URL"
      :label="t('game_data.changes')"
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
import { APP_CHANGES_URL, APP_RELEASES_URL } from "@ipc/ext/brand";
import { Host } from "@/web/background/IPC";
import { ExtButton, ExtIcon } from "../components";
import { useExtI18n } from "../i18n";
import {
  currentNotice as notice,
  dismissNotice,
  gameDataBusy,
  noticeTitle,
  searchGameData,
  useNewGameData,
} from "./game-data-store";

/**
 * Faixa no alto do painel. O que pede ação tem cor e botão cheio; o que só informa fica discreto, com um
 * link para quem quiser ler.
 */
const { t } = useExtI18n();
const title = computed(() =>
  notice.value ? noticeTitle(notice.value, t) : "",
);
const icon = computed(() => {
  if (notice.value?.kind === "updated") return "check";
  return notice.value?.kind === "ready" ? "refresh" : "warning";
});

/** O instalado já baixou a versão nova: falta só reiniciar. */
const appReady = computed(
  () => Host.updateInfo.value.state === "update-downloaded",
);
function restartApp() {
  Host.sendEvent({
    name: "CLIENT->MAIN::user-action",
    payload: { action: "update-and-restart" },
  });
}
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
  color: var(--ext-ink);
}
.ext-gdata[data-kind="behind"],
.ext-gdata[data-kind="app"] {
  --tone: var(--ext-verdict-caution);
}
/* Só informa: sem fundo nem cor de alerta. */
.ext-gdata[data-kind="updated"] {
  --tone: var(--ext-muted);
  padding-block: 0;
  background: none;
}
.ext-gdata[data-kind="updated"] strong {
  color: var(--ext-muted);
  font-weight: 400;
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
</style>
