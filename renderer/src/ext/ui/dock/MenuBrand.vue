<template>
  <!-- Quem é o app: o ícone, igual em todas as skins, o nome, a versão dos dados e a build seguida. -->
  <div
    class="ext-brand"
    :class="{ 'ext-brand--tall': vertical, 'ext-brand--compact': compact }"
  >
    <img class="ext-brand__logo" src="/images/ext/app-icon.webp" alt="" />
    <div class="ext-brand__body">
      <div class="ext-brand__top">
        <strong class="ext-brand__name">{{ APP_NAME }}</strong>
        <span
          v-if="!vertical && appVersion"
          class="ext-brand__app-ver"
          :title="versionTooltip"
          >v{{ appVersion }}</span
        >
        <a
          v-if="!vertical && data"
          class="ext-brand__ver"
          :class="{
            'ext-brand__old': staleGameData,
            'ext-brand__new': fresh,
          }"
          :href="APP_CHANGES_URL"
          target="_blank"
          rel="noopener"
          :title="versionTooltip"
          @click="fresh && dismissNotice()"
          >{{ t("game_data.stale_short", [data]) }}</a
        >
      </div>
      <template v-if="!compact && !vertical">
        <button
          v-if="followed"
          type="button"
          class="ext-brand__follow-inline"
          :title="followed.name"
          @click="openWidget?.('ext-build-checker')"
        >
          {{ followed.name }}
        </button>
        <span v-else>Path of Exile 2</span>
      </template>
      <template v-else-if="vertical">
        <span>Path of Exile 2</span>
        <span>Overlay by Toolsfera</span>
      </template>
    </div>
    <div v-if="vertical && (appVersion || data)" class="ext-brand__data">
      <span v-if="appVersion">App v{{ appVersion }}</span>
      <span
        v-if="data"
        :class="{ 'ext-brand__old': staleGameData }"
        :title="versionTooltip"
        >{{ t("game_data.stale_short", [data]) }}</span
      >
      <a
        class="ext-link"
        :class="{ 'ext-brand__new': fresh }"
        :href="APP_CHANGES_URL"
        target="_blank"
        rel="noopener"
        @click="fresh && dismissNotice()"
        >{{ t("game_data.changes") }}</a
      >
    </div>
    <!-- O que o app segue agora, à vista em qualquer tela. -->
    <button
      v-if="vertical && followed"
      type="button"
      class="ext-brand__data ext-brand__follow"
      :title="followed.name"
      @click="openWidget?.('ext-build-checker')"
    >
      {{ t(`build_checker.following.short.${followed.kind}`) }}
      <span>{{ followed.name }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { APP_CHANGES_URL, APP_NAME } from "@ipc/ext/brand";
import { Host } from "@/web/background/IPC";
import {
  currentNotice,
  dismissNotice,
  gameData,
  staleGameData,
} from "../game-data/game-data-store";
import { useModGuide } from "../build-checker/mod-guide";
import { selectedBuild } from "../build-checker/selected-build";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";

defineProps<{ vertical?: boolean; compact?: boolean }>();
const { t } = useExtI18n();
const appVersion = computed(() =>
  Host.version.value && Host.version.value !== "0.0.00000"
    ? Host.version.value
    : "",
);
const data = computed(() => gameData.value?.using.game);
const versionTooltip = computed(() => {
  const parts: string[] = [];
  if (appVersion.value) parts.push(`App v${appVersion.value}`);
  if (data.value) parts.push(t("game_data.stale_short", [data.value]));
  if (staleGameData.value) {
    parts.push(
      t("game_data.stale", [
        staleGameData.value.game,
        staleGameData.value.data,
      ]),
    );
  }
  return parts.join(" · ") || t("game_data.changes");
});
/** Os dados trocaram desde a última vez: o link chama atenção até a pessoa abrir. */
const fresh = computed(() => currentNotice.value?.kind === "updated");
const openWidget = useOpenWidget();
const { guide } = useModGuide(() => undefined);
const followed = computed(() => {
  const character = selectedBuild.value?.character;
  if (!character) return guide.value;
  return {
    kind: "build",
    name: t("build_checker.summary", {
      cls: character.ascendancy ?? character.className ?? "?",
      level: character.level,
    }),
  };
});
</script>

<style scoped>
.ext-brand {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: flex-start;
  gap: var(--ext-space-2);
  width: auto;
  min-width: 8.5rem;
  max-width: 13.5rem;
  color: var(--ext-muted);
  font-size: 0.75rem;
  line-height: 1.25;
  white-space: nowrap;
}
.ext-brand--tall {
  flex-direction: column;
  justify-content: center;
  width: 8.5rem;
  text-align: center;
}
.ext-brand__logo {
  width: 2.5rem;
  height: 2.5rem;
  flex-shrink: 0;
}
.ext-brand--tall .ext-brand__logo {
  width: 4rem;
  height: 4rem;
}
.ext-brand__body {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.ext-brand__top {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--ext-space-1);
}
.ext-brand__app-ver {
  color: var(--ext-muted);
  font-size: 0.68rem;
  font-variant-numeric: tabular-nums;
}
.ext-brand--tall .ext-brand__top {
  justify-content: center;
}
.ext-brand__ver {
  padding: 0 0.3rem;
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  color: var(--ext-muted);
  font-size: 0.68rem;
  line-height: 1.35;
  text-decoration: none;
  font-variant-numeric: tabular-nums;
}
.ext-brand__ver:hover {
  border-color: var(--ext-bronze);
  color: var(--ext-gold);
}
.ext-brand__follow-inline {
  overflow: hidden;
  padding: 0;
  color: var(--ext-ink);
  font: inherit;
  font-size: 0.72rem;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ext-brand__follow-inline:hover {
  color: var(--ext-gold);
}
.ext-brand--compact {
  min-width: 0;
  max-width: none;
  gap: var(--ext-space-1);
}
.ext-brand--compact .ext-brand__logo {
  width: 1.75rem;
  height: 1.75rem;
}
.ext-brand--compact .ext-brand__name {
  font-size: 0.95rem;
}
.ext-brand__data {
  width: 100%;
  margin-top: var(--ext-space-1);
  padding-top: var(--ext-space-2);
  border-top: 1px solid var(--ext-line);
}
.ext-brand__data span {
  color: var(--ext-ink);
}
.ext-brand__follow > span {
  overflow: hidden;
  text-overflow: ellipsis;
}
.ext-brand__follow:hover > span {
  color: var(--ext-gold);
}
.ext-brand__old {
  color: var(--ext-verdict-caution);
}
.ext-brand__new {
  font-weight: 600;
  color: var(--ext-gold);
}
.ext-brand__name,
.ext-brand span {
  display: block;
}
.ext-brand__name {
  color: var(--ext-gold);
  font: normal var(--ext-text-title) / 1.05 var(--ext-font-display);
}
</style>
