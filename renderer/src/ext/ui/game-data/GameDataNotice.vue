<template>
  <section
    v-if="notice && notice.kind !== 'updated'"
    class="ext-gdata"
    :data-kind="notice.kind"
    role="status"
  >
    <AppIcon :name="icon" />
    <div class="ext-gdata__text">
      <strong>{{ title }}</strong>
      <span>{{ t(`game_data.${notice.kind}.text`) }}</span>
    </div>
    <AppButton
      v-if="notice.kind === 'ready'"
      variant="primary"
      icon="refresh"
      :label="t('game_data.use')"
      @click="useNewGameData"
    />
    <template v-else-if="notice.kind === 'app'">
      <AppButton
        v-if="appReady"
        variant="primary"
        icon="refresh"
        :label="t('game_data.restart')"
        @click="restartApp"
      />
      <AppButton
        v-else
        variant="primary"
        :href="APP_RELEASES_URL"
        :label="t('game_data.download')"
      />
    </template>
    <AppButton
      v-else-if="notice.kind === 'behind'"
      icon="refresh"
      :loading="gameDataBusy"
      :label="t('game_data.search')"
      @click="searchGameData"
    />
    <AppButton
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
import { APP_RELEASES_URL } from "@ipc/ext/brand";
import { Host } from "../../adapters/ee2/ipc";
import { AppButton, AppIcon } from "../components";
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
 * Faixa no alto do painel, só para o que pede ação. Os dados em uso e o que mudou neles ficam embaixo do
 * logo, no menu (`MenuBrand.vue`).
 */
const { t } = useExtI18n();
const title = computed(() =>
  notice.value ? noticeTitle(notice.value, t) : "",
);
const icon = computed(() => {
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
  background: color-mix(
    in srgb,
    oklch(from var(--tone) var(--ext-tint)) 14%,
    var(--ext-panel)
  );
  color: var(--ext-ink);
}
.ext-gdata[data-kind="behind"],
.ext-gdata[data-kind="app"] {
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
</style>
